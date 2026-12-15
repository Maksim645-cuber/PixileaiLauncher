use serde::{Deserialize, Serialize};
use std::path::PathBuf;
use std::process::Stdio;
use std::sync::{Arc, Mutex};
use std::time::{Duration, SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, Emitter, State};
use tokio::io::{AsyncBufReadExt, BufReader};
use tokio::process::Command;

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LaunchRequest {
    pub profile_id: String,
    pub profile_name: String,
    pub mc_version: String,
    pub loader: String,
    pub username: String,
    pub java_path: String,
    pub ram_gb: u32,
    pub aikar_flags: bool,
    pub custom_jvm_args: String,
    pub game_dir: Option<String>,
    pub custom_jar_path: Option<String>,
    pub resolution_width: u32,
    pub resolution_height: u32,
    pub fullscreen: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LaunchResponse {
    pub pid: u32,
    pub mode: String, // "game" | "script" | "jvm_probe"
    pub instance_dir: String,
    pub java_binary: String,
    pub command_preview: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ProcessStatus {
    pub running: bool,
    pub pid: Option<u32>,
    pub profile_id: Option<String>,
    pub mode: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LogEvent {
    pub timestamp: String,
    pub level: String,
    pub thread: String,
    pub message: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ExitEvent {
    pub profile_id: String,
    pub pid: u32,
    pub exit_code: Option<i32>,
    pub mode: String,
}

struct RunningProcess {
    pid: u32,
    profile_id: String,
    mode: String,
}

#[derive(Default, Clone)]
pub struct ProcessState {
    inner: Arc<Mutex<Option<RunningProcess>>>,
}

impl ProcessState {
    pub fn terminate_sync(&self) {
        let maybe_pid = self.inner.lock().ok().and_then(|g| g.as_ref().map(|p| p.pid));
        if let Some(pid) = maybe_pid {
            let _ = std::process::Command::new("kill")
                .args(["-TERM", &pid.to_string()])
                .status();
            std::thread::sleep(Duration::from_millis(300));
            let _ = std::process::Command::new("kill")
                .args(["-KILL", &pid.to_string()])
                .status();
            if let Ok(mut guard) = self.inner.lock() {
                *guard = None;
            }
        }
    }
}

fn timestamp_now() -> String {
    let secs = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);
    let tod = secs % 86_400;
    let h = tod / 3_600;
    let m = (tod % 3_600) / 60;
    let s = tod % 60;
    format!("{:02}:{:02}:{:02}", h, m, s)
}

fn emit_log(app: &AppHandle, level: &str, thread: &str, message: impl Into<String>) {
    let _ = app.emit(
        "mc-log",
        LogEvent {
            timestamp: timestamp_now(),
            level: level.to_string(),
            thread: thread.to_string(),
            message: message.into(),
        },
    );
}

fn build_jvm_args(req: &LaunchRequest) -> Vec<String> {
    let min_ram = (req.ram_gb / 2).max(2);
    let mut args = vec![format!("-Xms{}G", min_ram), format!("-Xmx{}G", req.ram_gb)];
    if req.aikar_flags {
        let region = if req.ram_gb >= 12 { "32M" } else { "16M" };
        let new_pct = if req.ram_gb >= 12 { "40" } else { "30" };
        let max_new = if req.ram_gb >= 12 { "50" } else { "40" };
        for flag in [
            "-XX:+UseG1GC",
            "-XX:+ParallelRefProcEnabled",
            "-XX:MaxGCPauseMillis=200",
            "-XX:+UnlockExperimentalVMOptions",
            "-XX:+DisableExplicitGC",
            "-XX:+AlwaysPreTouch",
        ] {
            args.push(flag.to_string());
        }
        args.push(format!("-XX:G1NewSizePercent={}", new_pct));
        args.push(format!("-XX:G1MaxNewSizePercent={}", max_new));
        args.push(format!("-XX:G1HeapRegionSize={}", region));
        for flag in [
            "-XX:G1ReservePercent=20",
            "-XX:G1HeapWastePercent=5",
            "-XX:G1MixedGCCountTarget=4",
            "-XX:InitiatingHeapOccupancyPercent=15",
            "-XX:G1MixedGCLiveThresholdPercent=90",
            "-XX:SurvivorRatio=32",
            "-XX:+PerfDisableSharedMem",
            "-XX:MaxTenuringThreshold=1",
            "-Dusing.aikars.flags=https://mcflags.emc.gs",
        ] {
            args.push(flag.to_string());
        }
    } else {
        args.push("-XX:+UseG1GC".to_string());
    }

    for extra in req.custom_jvm_args.split_whitespace() {
        if !extra.is_empty() {
            args.push(extra.to_string());
        }
    }
    args
}

fn resolve_java_binary(requested: &str) -> Result<String, String> {
    let trimmed = requested.trim();
    if !trimmed.is_empty() && PathBuf::from(trimmed).is_file() {
        return Ok(trimmed.to_string());
    }
    let detected = super::java::detect_java_runtimes();
    if let Some(first) = detected.into_iter().next() {
        return Ok(first.path);
    }
    Err("No Java runtime found on this system. Install jre-openjdk via pacman -S jre-openjdk or pick a custom Java path in Settings.".to_string())
}

#[tauri::command]
pub async fn launch_instance(
    app: AppHandle,
    state: State<'_, ProcessState>,
    req: LaunchRequest,
) -> Result<LaunchResponse, String> {
    // Reject duplicate launches while a child process is already alive.
    {
        let guard = state
            .inner
            .lock()
            .map_err(|_| "Process state lock poisoned".to_string())?;
        if let Some(active) = guard.as_ref() {
            return Err(format!(
                "Instance '{}' is already running (PID {}). Stop it before launching another.",
                active.profile_id, active.pid
            ));
        }
    }

    let instance_dir =
        super::instances::resolve_instance_dir(req.game_dir.as_deref(), &req.profile_id);
    super::instances::create_subdirs(&instance_dir)?;

    let java_bin = resolve_java_binary(&req.java_path)?;
    let jvm_args = build_jvm_args(&req);

    // Check launch targets in priority order: custom JAR, instance client/minecraft JAR, launch.sh, else real JVM probe.
    let custom_jar = req
        .custom_jar_path
        .as_deref()
        .map(super::instances::expand_user_path)
        .filter(|p| p.is_file());
    let default_jar = [instance_dir.join("client.jar"), instance_dir.join("minecraft.jar")]
        .into_iter()
        .find(|p| p.is_file());
    let launch_script = instance_dir.join("launch.sh");

    let (mut cmd, mode, command_preview) = if let Some(jar_path) = custom_jar.or(default_jar) {
        let mut c = Command::new(&java_bin);
        let mut full_args = jvm_args.clone();
        full_args.push("-jar".to_string());
        full_args.push(jar_path.to_string_lossy().to_string());
        full_args.push("--username".to_string());
        full_args.push(req.username.clone());
        full_args.push("--version".to_string());
        full_args.push(req.mc_version.clone());
        full_args.push("--gameDir".to_string());
        full_args.push(instance_dir.to_string_lossy().to_string());
        full_args.push("--width".to_string());
        full_args.push(req.resolution_width.to_string());
        full_args.push("--height".to_string());
        full_args.push(req.resolution_height.to_string());
        if req.fullscreen {
            full_args.push("--fullscreen".to_string());
        }
        c.args(&full_args).current_dir(&instance_dir);
        let preview = format!("{} {}", java_bin, full_args.join(" "));
        (c, "game".to_string(), preview)
    } else if launch_script.is_file() {
        let mut c = Command::new("bash");
        c.arg(&launch_script)
            .current_dir(&instance_dir)
            .env("PIXILEAI_JAVA", &java_bin)
            .env("PIXILEAI_RAM_GB", req.ram_gb.to_string())
            .env("PIXILEAI_GAME_DIR", instance_dir.to_string_lossy().to_string())
            .env("PIXILEAI_USERNAME", &req.username)
            .env("PIXILEAI_VERSION", &req.mc_version)
            .env("PIXILEAI_LOADER", &req.loader)
            .env("PIXILEAI_WIDTH", req.resolution_width.to_string())
            .env("PIXILEAI_HEIGHT", req.resolution_height.to_string())
            .env("PIXILEAI_JVM_ARGS", jvm_args.join(" "));
        let preview = format!("bash {}", launch_script.to_string_lossy());
        (c, "script".to_string(), preview)
    } else {
        // Template instance: run the real Linux JVM binary with configured memory & GC flags to verify everything live.
        let mut c = Command::new(&java_bin);
        let mut probe_args = jvm_args.clone();
        probe_args.push("-XshowSettings:vm".to_string());
        probe_args.push("-version".to_string());
        c.args(&probe_args).current_dir(&instance_dir);
        let preview = format!("{} {}", java_bin, probe_args.join(" "));
        (c, "jvm_probe".to_string(), preview)
    };

    cmd.stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());

    emit_log(
        &app,
        "INFO",
        "launcher",
        format!(
            "Instance directory ready: {}",
            instance_dir.to_string_lossy()
        ),
    );
    emit_log(
        &app,
        "INFO",
        "jvm",
        format!(
            "Spawning {} for {} ({} {})",
            java_bin, req.profile_name, req.loader, req.mc_version
        ),
    );
    if mode == "jvm_probe" {
        emit_log(
            &app,
            "WARN",
            "launcher",
            "Template profile: no client.jar or launch.sh found in instance dir — running real JVM validation with your RAM & Aikar flags. Place client.jar or launch.sh in the instance folder for a full game launch.",
        );
    }

    let mut child = cmd
        .spawn()
        .map_err(|e| format!("Failed to spawn process ({}): {}", java_bin, e))?;

    let pid = child.id().unwrap_or(0);
    {
        let mut guard = state
            .inner
            .lock()
            .map_err(|_| "Process state lock poisoned".to_string())?;
        *guard = Some(RunningProcess {
            pid,
            profile_id: req.profile_id.clone(),
            mode: mode.clone(),
        });
    }

    emit_log(
        &app,
        "OK",
        "launcher",
        format!("Spawned native process PID {} (mode: {})", pid, mode),
    );

    if let Some(stdout) = child.stdout.take() {
        let app_clone = app.clone();
        tokio::spawn(async move {
            let mut lines = BufReader::new(stdout).lines();
            while let Ok(Some(line)) = lines.next_line().await {
                emit_log(&app_clone, "INFO", "stdout", line);
            }
        });
    }

    if let Some(stderr) = child.stderr.take() {
        let app_clone = app.clone();
        tokio::spawn(async move {
            let mut lines = BufReader::new(stderr).lines();
            while let Ok(Some(line)) = lines.next_line().await {
                let lvl = if line.contains("WARN") || line.contains("Error") || line.contains("Exception") {
                    "WARN"
                } else {
                    "INFO"
                };
                emit_log(&app_clone, lvl, "stderr", line);
            }
        });
    }

    let shared_state = state.inner.clone();
    let app_wait = app.clone();
    let profile_id_wait = req.profile_id.clone();
    let mode_wait = mode.clone();
    tokio::spawn(async move {
        let exit_code = match child.wait().await {
            Ok(status) => status.code(),
            Err(e) => {
                emit_log(&app_wait, "WARN", "launcher", format!("Wait error: {}", e));
                None
            }
        };

        if let Ok(mut guard) = shared_state.lock() {
            if guard.as_ref().map(|p| p.pid) == Some(pid) {
                *guard = None;
            }
        }

        let level = if exit_code == Some(0) { "OK" } else { "WARN" };
        emit_log(
            &app_wait,
            level,
            "launcher",
            format!(
                "Process PID {} exited (code {:?})",
                pid, exit_code
            ),
        );
        let _ = app_wait.emit(
            "mc-exit",
            ExitEvent {
                profile_id: profile_id_wait,
                pid,
                exit_code,
                mode: mode_wait,
            },
        );
    });

    Ok(LaunchResponse {
        pid,
        mode,
        instance_dir: instance_dir.to_string_lossy().to_string(),
        java_binary: java_bin,
        command_preview,
    })
}

#[tauri::command]
pub async fn stop_instance(state: State<'_, ProcessState>, app: AppHandle) -> Result<(), String> {
    let pid = {
        let guard = state
            .inner
            .lock()
            .map_err(|_| "Process state lock poisoned".to_string())?;
        guard.as_ref().map(|p| p.pid)
    };

    let Some(target_pid) = pid else {
        return Ok(());
    };

    emit_log(
        &app,
        "WARN",
        "launcher",
        format!("Sending SIGTERM to process PID {}...", target_pid),
    );
    let _ = std::process::Command::new("kill")
        .args(["-TERM", &target_pid.to_string()])
        .status();

    tokio::time::sleep(Duration::from_millis(1200)).await;

    let still_alive = {
        state
            .inner
            .lock()
            .ok()
            .and_then(|g| g.as_ref().map(|p| p.pid))
            == Some(target_pid)
    };

    if still_alive {
        emit_log(
            &app,
            "WARN",
            "launcher",
            format!("Process PID {} did not exit; sending SIGKILL...", target_pid),
        );
        let _ = std::process::Command::new("kill")
            .args(["-KILL", &target_pid.to_string()])
            .status();
    }

    Ok(())
}

#[tauri::command]
pub fn get_process_status(state: State<'_, ProcessState>) -> ProcessStatus {
    match state.inner.lock() {
        Ok(guard) => match guard.as_ref() {
            Some(p) => ProcessStatus {
                running: true,
                pid: Some(p.pid),
                profile_id: Some(p.profile_id.clone()),
                mode: Some(p.mode.clone()),
            },
            None => ProcessStatus {
                running: false,
                pid: None,
                profile_id: None,
                mode: None,
            },
        },
        Err(_) => ProcessStatus {
            running: false,
            pid: None,
            profile_id: None,
            mode: None,
        },
    }
}
