use serde::Serialize;
use std::fs;
use std::path::PathBuf;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SystemInfo {
    pub os_name: String,
    pub os_id: String,
    pub kernel: String,
    pub arch: String,
    pub display_server: String,
    pub desktop_env: String,
    pub is_nvidia: bool,
    pub total_ram_gb: u64,
    pub available_ram_gb: u64,
    pub default_game_dir: String,
    pub data_home: String,
    pub archlinux_java_default: Option<String>,
}

fn read_os_release() -> (String, String) {
    let content = fs::read_to_string("/etc/os-release").unwrap_or_default();
    let mut pretty = String::new();
    let mut id = String::new();
    for line in content.lines() {
        if let Some(val) = line.strip_prefix("PRETTY_NAME=") {
            pretty = val.trim_matches('"').to_string();
        } else if let Some(val) = line.strip_prefix("ID=") {
            id = val.trim_matches('"').to_string();
        }
    }
    if pretty.is_empty() {
        pretty = std::env::consts::OS.to_string();
    }
    if id.is_empty() {
        id = std::env::consts::OS.to_string();
    }
    (pretty, id)
}

fn read_meminfo_gb() -> (u64, u64) {
    let content = fs::read_to_string("/proc/meminfo").unwrap_or_default();
    let mut total_kb: u64 = 0;
    let mut avail_kb: u64 = 0;
    for line in content.lines() {
        if let Some(rest) = line.strip_prefix("MemTotal:") {
            total_kb = rest
                .split_whitespace()
                .next()
                .and_then(|s| s.parse::<u64>().ok())
                .unwrap_or(0);
        } else if let Some(rest) = line.strip_prefix("MemAvailable:") {
            avail_kb = rest
                .split_whitespace()
                .next()
                .and_then(|s| s.parse::<u64>().ok())
                .unwrap_or(0);
        }
    }
    let to_gb = |kb: u64| -> u64 {
        if kb == 0 {
            16
        } else {
            ((kb as f64) / (1024.0 * 1024.0)).round().max(1.0) as u64
        }
    };
    (to_gb(total_kb), to_gb(avail_kb))
}

fn read_kernel() -> String {
    fs::read_to_string("/proc/sys/kernel/osrelease")
        .map(|s| s.trim().to_string())
        .unwrap_or_else(|_| "unknown".to_string())
}

pub fn default_data_root() -> PathBuf {
    dirs::data_local_dir()
        .unwrap_or_else(|| {
            dirs::home_dir()
                .unwrap_or_else(|| PathBuf::from("/tmp"))
                .join(".local/share")
        })
        .join("pixileai-launcher")
}

pub fn default_instances_dir() -> PathBuf {
    default_data_root().join("instances")
}

#[tauri::command]
pub fn get_system_info() -> SystemInfo {
    let (os_name, os_id) = read_os_release();
    let (total_ram_gb, available_ram_gb) = read_meminfo_gb();
    let display_server = if std::env::var_os("WAYLAND_DISPLAY").is_some()
        || std::env::var("XDG_SESSION_TYPE")
            .map(|v| v.eq_ignore_ascii_case("wayland"))
            .unwrap_or(false)
    {
        "Wayland".to_string()
    } else if std::env::var_os("DISPLAY").is_some() {
        "X11".to_string()
    } else {
        "Headless".to_string()
    };

    let desktop_env = std::env::var("XDG_CURRENT_DESKTOP")
        .or_else(|_| std::env::var("DESKTOP_SESSION"))
        .unwrap_or_else(|_| "Linux".to_string());

    let is_nvidia = std::path::Path::new("/proc/driver/nvidia/version").exists();
    let archlinux_java_default = super::java::read_archlinux_java_default();

    SystemInfo {
        os_name,
        os_id,
        kernel: read_kernel(),
        arch: std::env::consts::ARCH.to_string(),
        display_server,
        desktop_env,
        is_nvidia,
        total_ram_gb,
        available_ram_gb,
        default_game_dir: default_instances_dir().to_string_lossy().to_string(),
        data_home: default_data_root().to_string_lossy().to_string(),
        archlinux_java_default,
    }
}
