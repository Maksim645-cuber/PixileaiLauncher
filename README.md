# Pixileai Launcher (Arch Linux • Tauri v2)

A native, customizable Minecraft launcher built for **Arch Linux** with **Tauri v2**, **Rust**, **React 18**, **TypeScript**, **Tailwind CSS**, and **Lucide Icons**.

Runs natively on **Wayland** and **X11** as a Tauri desktop app (with automatic WebKitGTK DMABUF fallback on Wayland/NVIDIA) and gracefully falls back to an interactive web preview when opened in a regular browser.

## Features

- **Native Rust / Tauri v2 Backend (`src-tauri/src/`)**
  - **Linux Java Detection (`java.rs`)** — Reads `archlinux-java status`, scans `/usr/lib/jvm/*`, `/opt/*/bin/java`, `~/.jdks`, `~/.sdkman/candidates/java`, `$JAVA_HOME`, and `PATH`. Supports global and per-profile Java overrides.
  - **XDG Instance Management (`instances.rs`)** — Manages `~/.local/share/pixileai-launcher/instances/<profile>/{mods,shaderpacks,resourcepacks,saves,config,logs}` and opens folders via `xdg-open`.
  - **Real Process Spawning & Streaming (`process.rs`)** — Spawns real `client.jar`/`minecraft.jar`, custom `launch.sh`, or a real JVM validation probe (with your configured RAM and Aikar's flags) for template profiles, streaming stdout/stderr live into the Console drawer via Tauri events with `SIGTERM` → `SIGKILL` shutdown support.
  - **Real Modrinth v2 API (`modrinth.rs`)** — Searches Modrinth and downloads `.jar`/`.zip` files directly into the selected profile's `mods/`, `shaderpacks/`, or `resourcepacks/` folder (falls back gracefully to the curated local catalog offline or in browser preview).
  - **Arch Linux Environment Probe (`system.rs`)** — Reads `/etc/os-release`, `/proc/meminfo`, `/proc/sys/kernel/osrelease`, Wayland/X11 session type, desktop environment, and NVIDIA presence.
- **Full Desktop UI (6 Views)**
  - **Play (Home)** — Crossfading voxel shader wallpapers, quick-switch profile cards, collapsible Pre-Launch Quick Mod/Shader drawer, inline RAM optimizer popover, `PLAY` launch sequence, running telemetry HUD, and live Console drawer.
  - **Modpacks & Instances** — Search/filter, Create/Edit (with per-profile Java & `client.jar` overrides), Duplicate, Delete, Quick Launch, and real `xdg-open` folder button.
  - **3D Skin & Cape Studio** — Drag-to-orbit CSS 3D voxel character previewer, `Idle`/`Walk`/`Wave` poses, Classic/Slim toggle, hat layer, fluttering capes, curated wardrobe, and `64×64` `.png` upload synced to the top-bar avatar.
  - **Mods & Shaders Hub** — Live Modrinth v2 search + curated fallback, 1-click install/remove synced with Play's pre-launch drawer.
  - **Appearance & Theme** — 5 live accent colors, 3 visual modes (`Glassmorphism`, `Cyberpunk Neon`, `Minimalist Matte`), border radius slider, blur/opacity controls, animated particle canvas, and custom wallpaper upload.
  - **Settings** — Detected Arch Linux environment card, Java runtime list, color-coded 2GB–16GB RAM slider, 1-click **Auto-Optimize FPS (Aikar's Flags)** toggle with copyable JVM flags, resolution presets, fullscreen & **System Window Decorations** toggles.

## Quick Start on Arch Linux

### 1. Install Dependencies

```bash
sudo pacman -S --needed base-devel webkit2gtk-4.1 gtk3 libayatana-appindicator librsvg xdg-utils rust cargo nodejs npm jre-openjdk
```

### 2. Development Mode

```bash
npm install
npm run tauri dev
```

### 3. Production Binary Build

```bash
npm run tauri build
```

### 4. Build & Install the Arch Package (`makepkg`)

```bash
BUILDDIR=/tmp/pixileai-makepkg makepkg -sic
```

(Or simply `makepkg -si` directly from the repo root — `PKGBUILD` excludes the React `src/` build dir automatically. Using `BUILDDIR=/tmp/...` keeps the repo's `src/` directory spotless.)

This builds the release binary (`src-tauri/target/release/pixileai-launcher`) and installs:
- `/usr/bin/pixileai-launcher`
- `/usr/share/applications/pixileai-launcher.desktop`
- `/usr/share/icons/hicolor/{32x32,128x128,256x256,512x512}/apps/pixileai-launcher.png`
- `/usr/share/icons/hicolor/scalable/apps/pixileai-launcher.svg`
- `/usr/share/licenses/pixileai-launcher/LICENSE`

## Wayland & X11 Notes

- On **Wayland** or **NVIDIA** systems, `src-tauri/src/main.rs` automatically sets `WEBKIT_DISABLE_DMABUF_RENDERER=1` (unless you override it) to avoid WebKitGTK 4.1 rendering artifacts.
- On tiling WMs (Hyprland, Sway) or KDE/GNOME, toggle **System Window Decorations** in **Settings** to switch between the custom glass titlebar (`data-tauri-drag-region`) and native OS decorations.
- To launch a full modded/vanilla game directly from an instance folder, drop `client.jar` (or a custom executable `launch.sh`) into `~/.local/share/pixileai-launcher/instances/<profile-id>/`, or set the **Custom client.jar** path in the instance's Edit modal. Otherwise, hitting **Play** executes a real Java JVM probe with your configured RAM and Aikar's flags and streams the live output into the Console drawer.
