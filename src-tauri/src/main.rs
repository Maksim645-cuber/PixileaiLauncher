// Prevents additional console window on Windows in release; no-op on Linux.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn configure_linux_webkit_env() {
    #[cfg(target_os = "linux")]
    {
        // Improve WebKitGTK 4.1 rendering stability on Arch Linux Wayland / NVIDIA systems.
        let is_wayland = std::env::var_os("WAYLAND_DISPLAY").is_some()
            || std::env::var("XDG_SESSION_TYPE")
                .map(|v| v.eq_ignore_ascii_case("wayland"))
                .unwrap_or(false);
        let has_nvidia = std::path::Path::new("/proc/driver/nvidia/version").exists();

        if (is_wayland || has_nvidia) && std::env::var_os("WEBKIT_DISABLE_DMABUF_RENDERER").is_none()
        {
            std::env::set_var("WEBKIT_DISABLE_DMABUF_RENDERER", "1");
        }
    }
}

fn main() {
    configure_linux_webkit_env();
    pixileai_launcher_lib::run();
}
