use serde::Serialize;
use std::collections::HashSet;
use std::fs;
use std::path::{Path, PathBuf};
use std::process::Command;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct JavaRuntime {
    pub path: String,
    pub version: String,
    pub major_version: u32,
    pub vendor: String,
    pub label: String,
    pub source: String,
    pub is_default: bool,
}

fn is_executable(path: &Path) -> bool {
    if !path.is_file() {
        return false;
    }
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        return fs::metadata(path)
            .map(|m| m.permissions().mode() & 0o111 != 0)
            .unwrap_or(false);
    }
    #[cfg(not(unix))]
    {
        true
    }
}

pub fn read_archlinux_java_default() -> Option<String> {
    let output = Command::new("archlinux-java").arg("status").output().ok()?;
    if !output.status.success() {
        return None;
    }
    let stdout = String::from_utf8_lossy(&output.stdout);
    for line in stdout.lines() {
        if let Some(rest) = line.strip_suffix("(default)") {
            let env_name = rest.trim();
            if !env_name.is_empty() {
                return Some(env_name.to_string());
            }
        }
    }
    None
}

fn parse_major(version: &str) -> u32 {
    if let Some(after_one) = version.strip_prefix("1.") {
        return after_one
            .split(|c: char| !c.is_ascii_digit())
            .next()
            .and_then(|s| s.parse().ok())
            .unwrap_or(8);
    }
    version
        .split(|c: char| !c.is_ascii_digit())
        .next()
        .and_then(|s| s.parse().ok())
        .unwrap_or(0)
}

fn probe_java_binary(java_bin: &Path, source: &str, default_env: &Option<String>) -> Option<JavaRuntime> {
    if !is_executable(java_bin) {
        return None;
    }
    let output = Command::new(java_bin).arg("-version").output().ok()?;
    // `java -version` prints to stderr on HotSpot/OpenJDK.
    let combined = format!(
        "{}\n{}",
        String::from_utf8_lossy(&output.stderr),
        String::from_utf8_lossy(&output.stdout)
    );
    let first_line = combined.lines().next()?.trim();
    let version = first_line
        .split('"')
        .nth(1)
        .unwrap_or("unknown")
        .to_string();
    let major_version = parse_major(&version);

    let lower = combined.to_lowercase();
    let vendor = if lower.contains("temurin") || lower.contains("adoptium") {
        "Eclipse Temurin"
    } else if lower.contains("zulu") || lower.contains("azul") {
        "Azul Zulu"
    } else if lower.contains("graal") {
        "GraalVM"
    } else if lower.contains("openjdk") {
        "OpenJDK"
    } else {
        "Java Runtime"
    }
    .to_string();

    let canonical = fs::canonicalize(java_bin).unwrap_or_else(|_| java_bin.to_path_buf());
    let path_str = canonical.to_string_lossy().to_string();

    let is_default = default_env
        .as_ref()
        .map(|env| path_str.contains(&format!("/usr/lib/jvm/{env}/")))
        .unwrap_or(false)
        || source == "PATH";

    let label = format!("Java {} ({})", version, vendor);
    Some(JavaRuntime {
        path: path_str,
        version,
        major_version,
        vendor,
        label,
        source: source.to_string(),
        is_default,
    })
}

fn collect_candidates() -> Vec<(PathBuf, String)> {
    let mut list: Vec<(PathBuf, String)> = Vec::new();

    // 1. $JAVA_HOME
    if let Ok(java_home) = std::env::var("JAVA_HOME") {
        list.push((PathBuf::from(java_home).join("bin/java"), "JAVA_HOME".to_string()));
    }

    // 2. Arch Linux standard JVM directory (/usr/lib/jvm/*)
    let jvm_root = Path::new("/usr/lib/jvm");
    if let Ok(entries) = fs::read_dir(jvm_root) {
        for entry in entries.flatten() {
            let entry_path = entry.path();
            if entry_path.is_dir() {
                let name = entry.file_name().to_string_lossy().to_string();
                let source = if name == "default" || name == "default-runtime" {
                    "archlinux-java".to_string()
                } else {
                    "/usr/lib/jvm".to_string()
                };
                list.push((entry_path.join("bin/java"), source));
            }
        }
    }

    // 3. Common alternative Linux install prefixes (/opt, ~/.jdks, SDKMAN)
    if let Ok(entries) = fs::read_dir("/opt") {
        for entry in entries.flatten() {
            let bin = entry.path().join("bin/java");
            if bin.is_file() {
                list.push((bin, "/opt".to_string()));
            }
        }
    }

    if let Some(home) = dirs::home_dir() {
        for base in [home.join(".jdks"), home.join(".sdkman/candidates/java")] {
            if let Ok(entries) = fs::read_dir(base) {
                for entry in entries.flatten() {
                    let bin = entry.path().join("bin/java");
                    if bin.is_file() {
                        list.push((bin, "user-jvm".to_string()));
                    }
                }
            }
        }
    }

    // 4. `which java` on PATH
    if let Ok(out) = Command::new("which").arg("java").output() {
        if out.status.success() {
            let p = String::from_utf8_lossy(&out.stdout).trim().to_string();
            if !p.is_empty() {
                list.push((PathBuf::from(p), "PATH".to_string()));
            }
        }
    }

    list
}

#[tauri::command]
pub fn detect_java_runtimes() -> Vec<JavaRuntime> {
    let default_env = read_archlinux_java_default();
    let mut seen: HashSet<String> = HashSet::new();
    let mut runtimes: Vec<JavaRuntime> = Vec::new();

    for (candidate, source) in collect_candidates() {
        if let Ok(canon) = fs::canonicalize(&candidate) {
            let key = canon.to_string_lossy().to_string();
            if seen.contains(&key) {
                continue;
            }
            if let Some(rt) = probe_java_binary(&canon, &source, &default_env) {
                seen.insert(key);
                runtimes.push(rt);
            }
        }
    }

    // Sort: default first, then newest major version descending.
    runtimes.sort_by(|a, b| {
        b.is_default
            .cmp(&a.is_default)
            .then_with(|| b.major_version.cmp(&a.major_version))
            .then_with(|| a.path.cmp(&b.path))
    });

    runtimes
}
