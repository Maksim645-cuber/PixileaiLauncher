mod commands;

use commands::process::ProcessState;
use tauri::{Manager, RunEvent};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let app = tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .manage(ProcessState::default())
        .invoke_handler(tauri::generate_handler![
            commands::system::get_system_info,
            commands::java::detect_java_runtimes,
            commands::instances::ensure_instance_dir,
            commands::instances::list_instance_files,
            commands::instances::open_instance_folder,
            commands::instances::remove_addon_file,
            commands::process::launch_instance,
            commands::process::stop_instance,
            commands::process::get_process_status,
            commands::modrinth::modrinth_search,
            commands::modrinth::modrinth_install_addon,
        ])
        .build(tauri::generate_context!())
        .expect("error while building Pixileai Launcher");

    app.run(|app_handle, event| {
        if let RunEvent::Exit = event {
            let state = app_handle.state::<ProcessState>();
            state.terminate_sync();
        }
    });
}
