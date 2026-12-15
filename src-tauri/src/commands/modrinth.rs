use serde::{Deserialize, Serialize};
use std::time::Duration;
use tokio::fs;

const MODRINTH_API: &str = "https://api.modrinth.com/v2";
const USER_AGENT: &str = "PixileaiLauncher/2.4.0 (Arch Linux; gg.pixileai.launcher)";

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ModrinthProject {
    pub project_id: String,
    pub slug: String,
    pub title: String,
    pub author: String,
    pub description: String,
    pub category: String,
    pub downloads: u64,
    pub follows: u64,
    pub latest_version: String,
    pub icon_url: Option<String>,
    pub date_modified: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InstallAddonResult {
    pub file_name: String,
    pub file_path: String,
    pub version_number: String,
    pub size_bytes: u64,
}

#[derive(Debug, Deserialize)]
struct ApiSearchResponse {
    hits: Vec<ApiSearchHit>,
}

#[derive(Debug, Deserialize)]
struct ApiSearchHit {
    project_id: String,
    slug: String,
    title: String,
    author: String,
    description: String,
    project_type: String,
    downloads: u64,
    follows: u64,
    latest_version: Option<String>,
    icon_url: Option<String>,
    date_modified: Option<String>,
}

#[derive(Debug, Deserialize)]
struct ApiVersion {
    version_number: String,
    files: Vec<ApiVersionFile>,
}

#[derive(Debug, Deserialize)]
struct ApiVersionFile {
    url: String,
    filename: String,
    primary: bool,
}

fn build_client() -> Result<reqwest::Client, String> {
    reqwest::Client::builder()
        .user_agent(USER_AGENT)
        .timeout(Duration::from_secs(25))
        .build()
        .map_err(|e| format!("Failed to create HTTP client: {}", e))
}

#[tauri::command]
pub async fn modrinth_search(
    query: String,
    category: Option<String>,
    mc_version: Option<String>,
    limit: Option<u32>,
) -> Result<Vec<ModrinthProject>, String> {
    let client = build_client()?;

    let mut facets: Vec<String> = Vec::new();
    if let Some(cat) = category.as_deref() {
        let project_type = match cat {
            "shader" => Some("shader"),
            "resourcepack" => Some("resourcepack"),
            "modpack" => Some("modpack"),
            "mod" => Some("mod"),
            _ => None,
        };
        if let Some(pt) = project_type {
            facets.push(format!("[\"project_type:{}\"]", pt));
        }
    }
    if let Some(ver) = mc_version.as_deref() {
        let v = ver.trim();
        if !v.is_empty() {
            facets.push(format!("[\"versions:{}\"]", v));
        }
    }

    let limit_str = limit.unwrap_or(20).clamp(1, 50).to_string();
    let mut params: Vec<(&str, String)> = vec![
        ("query", query),
        ("limit", limit_str),
        ("index", "relevance".to_string()),
    ];
    if !facets.is_empty() {
        params.push(("facets", format!("[{}]", facets.join(","))));
    }

    let resp = client
        .get(format!("{}/search", MODRINTH_API))
        .query(&params)
        .send()
        .await
        .map_err(|e| format!("Modrinth request failed: {}", e))?;

    if !resp.status().is_success() {
        return Err(format!("Modrinth API returned HTTP {}", resp.status()));
    }

    let parsed: ApiSearchResponse = resp
        .json()
        .await
        .map_err(|e| format!("Invalid Modrinth response: {}", e))?;

    Ok(parsed
        .hits
        .into_iter()
        .map(|h| ModrinthProject {
            project_id: h.project_id,
            slug: h.slug,
            title: h.title,
            author: h.author,
            description: h.description,
            category: h.project_type,
            downloads: h.downloads,
            follows: h.follows,
            latest_version: h.latest_version.unwrap_or_else(|| "latest".to_string()),
            icon_url: h.icon_url,
            date_modified: h.date_modified.unwrap_or_default(),
        })
        .collect())
}

#[tauri::command]
pub async fn modrinth_install_addon(
    slug: String,
    category: String,
    profile_id: String,
    mc_version: String,
    loader: Option<String>,
    game_dir: Option<String>,
) -> Result<InstallAddonResult, String> {
    let client = build_client()?;
    let instance_dir = super::instances::resolve_instance_dir(game_dir.as_deref(), &profile_id);
    super::instances::create_subdirs(&instance_dir)?;

    let versions_url = format!("{}/project/{}/version", MODRINTH_API, slug);

    // First try filtered by mc_version (and loader for mods); fall back to unfiltered latest release.
    let mut query_params: Vec<(&str, String)> = Vec::new();
    if !mc_version.trim().is_empty() {
        query_params.push(("game_versions", format!("[\"{}\"]", mc_version.trim())));
    }
    if category == "mod" {
        if let Some(l) = loader.as_deref() {
            let lower = l.to_ascii_lowercase();
            if lower == "fabric" || lower == "forge" || lower == "neoforge" || lower == "quilt" {
                query_params.push(("loaders", format!("[\"{}\"]", lower)));
            }
        }
    }

    let mut versions: Vec<ApiVersion> = client
        .get(&versions_url)
        .query(&query_params)
        .send()
        .await
        .map_err(|e| format!("Failed fetching versions for {}: {}", slug, e))?
        .json()
        .await
        .unwrap_or_default();

    if versions.is_empty() {
        let fallback_resp = client
            .get(&versions_url)
            .send()
            .await
            .map_err(|e| format!("Failed fetching fallback versions for {}: {}", slug, e))?;
        if !fallback_resp.status().is_success() {
            return Err(format!(
                "Modrinth version lookup returned HTTP {}",
                fallback_resp.status()
            ));
        }
        versions = fallback_resp
            .json()
            .await
            .map_err(|e| format!("Invalid version list for {}: {}", slug, e))?;
    }

    let selected = versions
        .into_iter()
        .find(|v| !v.files.is_empty())
        .ok_or_else(|| format!("No downloadable files found on Modrinth for '{}'", slug))?;

    let file = selected
        .files
        .iter()
        .find(|f| f.primary)
        .or_else(|| selected.files.first())
        .ok_or_else(|| "Missing file metadata in Modrinth version".to_string())?;

    let safe_name = std::path::Path::new(&file.filename)
        .file_name()
        .and_then(|n| n.to_str())
        .filter(|n| !n.is_empty() && !n.contains(".."))
        .ok_or_else(|| "Unsafe filename returned by Modrinth".to_string())?
        .to_string();

    let download_resp = client
        .get(&file.url)
        .send()
        .await
        .map_err(|e| format!("Download failed for {}: {}", safe_name, e))?;

    if !download_resp.status().is_success() {
        return Err(format!(
            "Modrinth CDN returned HTTP {} for {}",
            download_resp.status(),
            safe_name
        ));
    }

    let bytes = download_resp
        .bytes()
        .await
        .map_err(|e| format!("Failed reading download stream: {}", e))?;
    let size_bytes = bytes.len() as u64;

    let subfolder = super::instances::category_to_subfolder(&category);
    let dest = instance_dir.join(subfolder).join(&safe_name);
    fs::write(&dest, &bytes)
        .await
        .map_err(|e| format!("Failed writing {}: {}", dest.to_string_lossy(), e))?;

    Ok(InstallAddonResult {
        file_name: safe_name,
        file_path: dest.to_string_lossy().to_string(),
        version_number: selected.version_number,
        size_bytes,
    })
}
