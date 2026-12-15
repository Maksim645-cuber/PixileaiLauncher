use serde::Serialize;
use std::fs;
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InstanceDirInfo {
    pub profile_id: String,
    pub path: String,
    pub mods_dir: String,
    pub shaderpacks_dir: String,
    pub resourcepacks_dir: String,
    pub has_client_jar: bool,
    pub has_launch_script: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InstalledFileEntry {
    pub file_name: String,
    pub category: String,
    pub size_bytes: u64,
    pub path: String,
}

pub fn expand_user_path(raw: &str) -> PathBuf {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return super::system::default_instances_dir();
    }
    if let Some(rest) = trimmed.strip_prefix("~/") {
        if let Some(home) = dirs::home_dir() {
            return home.join(rest);
        }
    }
    if trimmed == "~" {
        if let Some(home) = dirs::home_dir() {
            return home;
        }
    }
    PathBuf::from(trimmed)
}

pub fn sanitize_slug(raw: &str) -> String {
    let cleaned: String = raw
        .chars()
        .map(|c| {
            if c.is_ascii_alphanumeric() || c == '-' || c == '_' {
                c.to_ascii_lowercase()
            } else {
                '-'
            }
        })
        .collect();
    let trimmed = cleaned.trim_matches('-');
    if trimmed.is_empty() {
        "default-instance".to_string()
    } else {
        trimmed.to_string()
    }
}

pub fn resolve_instance_dir(base_dir: Option<&str>, profile_id: &str) -> PathBuf {
    let base = match base_dir {
        Some(dir) if !dir.trim().is_empty() => expand_user_path(dir),
        _ => super::system::default_instances_dir(),
    };
    base.join(sanitize_slug(profile_id))
}

pub fn create_subdirs(instance_dir: &Path) -> Result<(), String> {
    for sub in ["mods", "shaderpacks", "resourcepacks", "saves", "config", "logs"] {
        fs::create_dir_all(instance_dir.join(sub))
            .map_err(|e| format!("Failed to create {}: {}", sub, e))?;
    }
    Ok(())
}

pub fn category_to_subfolder(category: &str) -> &'static str {
    match category {
        "shader" => "shaderpacks",
        "resourcepack" => "resourcepacks",
        "modpack" => "config",
        _ => "mods",
    }
}

#[tauri::command]
pub fn ensure_instance_dir(
    profile_id: String,
    game_dir: Option<String>,
) -> Result<InstanceDirInfo, String> {
    let dir = resolve_instance_dir(game_dir.as_deref(), &profile_id);
    create_subdirs(&dir)?;

    let has_client_jar = dir.join("client.jar").is_file() || dir.join("minecraft.jar").is_file();
    let has_launch_script = dir.join("launch.sh").is_file();

    Ok(InstanceDirInfo {
        profile_id,
        path: dir.to_string_lossy().to_string(),
        mods_dir: dir.join("mods").to_string_lossy().to_string(),
        shaderpacks_dir: dir.join("shaderpacks").to_string_lossy().to_string(),
        resourcepacks_dir: dir.join("resourcepacks").to_string_lossy().to_string(),
        has_client_jar,
        has_launch_script,
    })
}

#[tauri::command]
pub fn list_instance_files(
    profile_id: String,
    game_dir: Option<String>,
) -> Result<Vec<InstalledFileEntry>, String> {
    let dir = resolve_instance_dir(game_dir.as_deref(), &profile_id);
    create_subdirs(&dir)?;

    let mut out = Vec::new();
    for (category, sub) in [
        ("mod", "mods"),
        ("shader", "shaderpacks"),
        ("resourcepack", "resourcepacks"),
    ] {
        let folder = dir.join(sub);
        if let Ok(entries) = fs::read_dir(folder) {
            for entry in entries.flatten() {
                let p = entry.path();
                if p.is_file() {
                    let size_bytes = entry.metadata().map(|m| m.len()).unwrap_or(0);
                    out.push(InstalledFileEntry {
                        file_name: entry.file_name().to_string_lossy().to_string(),
                        category: category.to_string(),
                        size_bytes,
                        path: p.to_string_lossy().to_string(),
                    });
                }
            }
        }
    }
    out.sort_by(|a, b| a.category.cmp(&b.category).then_with(|| a.file_name.cmp(&b.file_name)));
    Ok(out)
}

#[tauri::command]
pub fn open_instance_folder(
    profile_id: String,
    game_dir: Option<String>,
    subfolder: Option<String>,
) -> Result<String, String> {
    let base = resolve_instance_dir(game_dir.as_deref(), &profile_id);
    create_subdirs(&base)?;

    let target = match subfolder.as_deref() {
        Some(sub) if !sub.is_empty() && !sub.contains("..") && !sub.contains('/') => base.join(sub),
        _ => base,
    };
    fs::create_dir_all(&target).map_err(|e| format!("Failed to prepare directory: {}", e))?;

    Command::new("xdg-open")
        .arg(&target)
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .spawn()
        .map_err(|e| format!("Failed to run xdg-open (install xdg-utils): {}", e))?;

    Ok(target.to_string_lossy().to_string())
}

#[tauri::command]
pub fn remove_addon_file(
    profile_id: String,
    category: String,
    file_name: String,
    game_dir: Option<String>,
) -> Result<(), String> {
    if file_name.is_empty() || file_name.contains('/') || file_name.contains("..") {
        return Err("Invalid addon filename".to_string());
    }
    let dir = resolve_instance_dir(game_dir.as_deref(), &profile_id);
    let sub = category_to_subfolder(&category);
    let target = dir.join(sub).join(&file_name);
    if target.is_file() {
        fs::remove_file(&target).map_err(|e| format!("Failed to remove {}: {}", file_name, e))?;
    }
    Ok(())
}
