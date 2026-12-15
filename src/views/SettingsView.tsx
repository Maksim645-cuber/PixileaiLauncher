import React from 'react';
import {
  FolderOpen,
  HardDrive,
  Loader2,
  Monitor,
  RefreshCw,
  RotateCcw,
  Shield,
  Terminal,
} from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';
import { RamOptimizer } from '../components/RamOptimizer';
import { RESOLUTION_PRESETS } from '../data/defaults';

const FALLBACK_JAVA_RUNTIMES = [
  {
    label: 'Java 21 (Arch OpenJDK Default)',
    path: '/usr/lib/jvm/default/bin/java',
    source: 'archlinux-java',
    isDefault: true,
  },
  {
    label: 'Java 17 (OpenJDK 17 LTS)',
    path: '/usr/lib/jvm/java-17-openjdk/bin/java',
    source: '/usr/lib/jvm',
    isDefault: false,
  },
  {
    label: 'Java 8 (Legacy 1.12 / 1.8)',
    path: '/usr/lib/jvm/java-8-openjdk/bin/java',
    source: '/usr/lib/jvm',
    isDefault: false,
  },
];

export const SettingsView: React.FC = () => {
  const {
    isNative,
    systemInfo,
    javaRuntimes,
    detectJavaLoading,
    refreshJavaRuntimes,
    settings,
    updateSettings,
    resetSettings,
    toggleNativeDecorations,
    openInstanceDir,
    selectedProfile,
  } = useLauncher();

  const displayedRuntimes = javaRuntimes.length > 0 ? javaRuntimes : FALLBACK_JAVA_RUNTIMES;

  return (
    <div className="view-enter relative z-10 h-full overflow-y-auto launcher-scroll px-6 py-6 lg:px-9">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="ui-title-glow text-2xl font-extrabold tracking-tight text-white">
              Launcher Settings
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Configure Arch Linux JVM runtimes, RAM/Aikar flags, XDG instance directories, and Wayland/X11 window behavior.
            </p>
          </div>
          <button
            type="button"
            onClick={resetSettings}
            className="inline-flex items-center gap-1.5 ui-btn-radius border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/10"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Restore Defaults
          </button>
        </div>

        {/* Native Arch Linux Environment Banner */}
        <section className="ui-panel flex flex-wrap items-center justify-between gap-4 px-5 py-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-white">
              <span
                className={`h-2 w-2 rounded-full ${isNative ? 'bg-emerald-400' : 'bg-amber-400'}`}
              />
              {isNative
                ? systemInfo?.osName ?? 'Arch Linux (Tauri v2 Native)'
                : 'Browser Preview Mode (Tauri v2 Ready)'}
              {systemInfo?.isNvidia && (
                <span className="rounded border border-amber-500/40 bg-amber-500/15 px-1.5 py-0.5 font-mono text-[9px] text-amber-300">
                  NVIDIA DMABUF GUARD
                </span>
              )}
            </div>
            <div className="font-mono text-[11px] text-slate-400">
              {isNative && systemInfo
                ? `Kernel ${systemInfo.kernel} • ${systemInfo.arch} • ${systemInfo.displayServer} (${systemInfo.desktopEnv}) • ${systemInfo.totalRamGb}GB host RAM (${systemInfo.availableRamGb}GB free)`
                : 'Run `npm run tauri dev` or install via `makepkg -si` on Arch Linux to enable native /usr/lib/jvm scanning, xdg-open, Modrinth downloads & process spawning.'}
            </div>
          </div>
          {systemInfo?.archlinuxJavaDefault && (
            <span className="ui-chip-radius border border-[rgb(var(--accent-rgb)/0.45)] bg-[rgb(var(--accent-rgb)/0.14)] px-2.5 py-1 font-mono text-[10px] font-semibold text-accent">
              archlinux-java: {systemInfo.archlinuxJavaDefault}
            </span>
          )}
        </section>

        {/* Interactive RAM & JVM Optimizer Card */}
        <section className="ui-panel p-5">
          <RamOptimizer />
        </section>

        <div className="grid gap-5 lg:grid-cols-2">
          {/* Java Runtime */}
          <section className="ui-panel space-y-4 p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
                <Terminal className="h-4 w-4 text-accent" /> Java Runtime
              </div>
              <button
                type="button"
                disabled={detectJavaLoading}
                onClick={() => void refreshJavaRuntimes()}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline disabled:opacity-50"
              >
                {detectJavaLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                Auto-Detect
              </button>
            </div>

            <div className="space-y-2">
              {displayedRuntimes.map((rt) => {
                const active = settings.javaPath === rt.path;
                return (
                  <button
                    key={rt.path}
                    type="button"
                    onClick={() => updateSettings({ javaPath: rt.path, javaVersion: rt.label })}
                    className={`flex w-full items-center justify-between gap-2 ui-chip-radius border px-3 py-2 text-left text-xs transition ${
                      active
                        ? 'border-[rgb(var(--accent-rgb)/0.65)] bg-[rgb(var(--accent-rgb)/0.14)] text-white'
                        : 'border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.07]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 font-semibold">
                        <span className="truncate">{rt.label}</span>
                        {rt.isDefault && (
                          <span className="shrink-0 rounded bg-white/10 px-1 py-0.5 font-mono text-[9px] text-emerald-300">
                            default
                          </span>
                        )}
                      </div>
                      <div className="truncate font-mono text-[10px] text-slate-500">
                        {rt.source} • {rt.path}
                      </div>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] text-slate-400">
                      {active ? 'Selected' : 'Use'}
                    </span>
                  </button>
                );
              })}
            </div>

            <label className="block space-y-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Java Executable Path
              </span>
              <input
                type="text"
                value={settings.javaPath}
                onChange={(e) => updateSettings({ javaPath: e.target.value })}
                className="w-full ui-chip-radius border border-white/10 bg-black/30 px-3 py-2 font-mono text-xs text-slate-200 outline-none focus:border-[rgb(var(--accent-rgb))]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Extra Custom JVM Arguments
              </span>
              <input
                type="text"
                value={settings.customJvmArgs}
                onChange={(e) => updateSettings({ customJvmArgs: e.target.value })}
                placeholder="-Dfml.readTimeout=120"
                className="w-full ui-chip-radius border border-white/10 bg-black/30 px-3 py-2 font-mono text-xs text-slate-200 outline-none focus:border-[rgb(var(--accent-rgb))]"
              />
            </label>
          </section>

          {/* Display Resolution Presets */}
          <section className="ui-panel space-y-4 p-5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
              <Monitor className="h-4 w-4 text-accent" /> Display &amp; Resolution
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {RESOLUTION_PRESETS.map((preset) => {
                const active =
                  settings.resolutionWidth === preset.w && settings.resolutionHeight === preset.h;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() =>
                      updateSettings({ resolutionWidth: preset.w, resolutionHeight: preset.h })
                    }
                    className={`ui-chip-radius border px-2.5 py-2 text-left transition ${
                      active
                        ? 'border-[rgb(var(--accent-rgb))] bg-[rgb(var(--accent-rgb)/0.16)] text-white'
                        : 'border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.07]'
                    }`}
                  >
                    <div className="font-mono text-xs font-bold">{preset.label}</div>
                    <div className="text-[10px] text-slate-400">{preset.sub}</div>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Width (px)
                </span>
                <input
                  type="number"
                  min={640}
                  max={7680}
                  value={settings.resolutionWidth}
                  onChange={(e) => updateSettings({ resolutionWidth: Number(e.target.value) || 1280 })}
                  className="w-full ui-chip-radius border border-white/10 bg-black/30 px-3 py-2 font-mono text-xs text-white outline-none focus:border-[rgb(var(--accent-rgb))]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Height (px)
                </span>
                <input
                  type="number"
                  min={480}
                  max={4320}
                  value={settings.resolutionHeight}
                  onChange={(e) => updateSettings({ resolutionHeight: Number(e.target.value) || 720 })}
                  className="w-full ui-chip-radius border border-white/10 bg-black/30 px-3 py-2 font-mono text-xs text-white outline-none focus:border-[rgb(var(--accent-rgb))]"
                />
              </label>
            </div>

            <div className="flex items-center justify-between ui-chip-radius border border-white/10 bg-white/[0.03] px-3.5 py-2.5">
              <div>
                <div className="text-xs font-bold text-white">Launch in Fullscreen</div>
                <div className="text-[11px] text-slate-400">Borderless exclusive mode on startup</div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.fullscreen}
                onClick={() => updateSettings({ fullscreen: !settings.fullscreen })}
                className={`relative h-6 w-11 rounded-full transition-colors ${
                  settings.fullscreen ? 'bg-accent' : 'bg-white/15'
                }`}
              >
                <span
                  className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                    settings.fullscreen ? 'translate-x-5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between ui-chip-radius border border-white/10 bg-white/[0.03] px-3.5 py-2.5">
              <div>
                <div className="text-xs font-bold text-white">System Window Decorations</div>
                <div className="text-[11px] text-slate-400">
                  Toggle OS titlebar (handy on KDE / GNOME / X11)
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.nativeDecorations}
                onClick={() => toggleNativeDecorations(!settings.nativeDecorations)}
                className={`relative h-6 w-11 rounded-full transition-colors ${
                  settings.nativeDecorations ? 'bg-accent' : 'bg-white/15'
                }`}
              >
                <span
                  className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                    settings.nativeDecorations ? 'translate-x-5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>
          </section>
        </div>

        {/* Launcher Behavior & Storage */}
        <section className="ui-panel grid gap-5 p-5 md:grid-cols-2">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
              <Shield className="h-4 w-4 text-accent" /> Behavior &amp; Integrations
            </div>

            <div className="flex items-center justify-between ui-chip-radius border border-white/10 bg-white/[0.03] px-3.5 py-2.5">
              <div>
                <div className="text-xs font-bold text-white">Discord Rich Presence</div>
                <div className="text-[11px] text-slate-400">Display active modpack &amp; server</div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.discordRpc}
                onClick={() => updateSettings({ discordRpc: !settings.discordRpc })}
                className={`relative h-6 w-11 rounded-full transition-colors ${
                  settings.discordRpc ? 'bg-accent' : 'bg-white/15'
                }`}
              >
                <span
                  className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                    settings.discordRpc ? 'translate-x-5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between ui-chip-radius border border-white/10 bg-white/[0.03] px-3.5 py-2.5">
              <div>
                <div className="text-xs font-bold text-white">Auto-Check Mod Updates</div>
                <div className="text-[11px] text-slate-400">Notify before launching outdated mods</div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.autoUpdateMods}
                onClick={() => updateSettings({ autoUpdateMods: !settings.autoUpdateMods })}
                className={`relative h-6 w-11 rounded-full transition-colors ${
                  settings.autoUpdateMods ? 'bg-accent' : 'bg-white/15'
                }`}
              >
                <span
                  className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                    settings.autoUpdateMods ? 'translate-x-5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
              <HardDrive className="h-4 w-4 text-accent" /> Instance Directory &amp; Launch Action
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={settings.gameDir}
                onChange={(e) => updateSettings({ gameDir: e.target.value })}
                className="flex-1 ui-chip-radius border border-white/10 bg-black/30 px-3 py-2 font-mono text-xs text-slate-200 outline-none focus:border-[rgb(var(--accent-rgb))]"
              />
              <button
                type="button"
                onClick={() => void openInstanceDir(selectedProfile.id)}
                className="ui-chip-radius border border-white/10 bg-white/[0.04] px-3 text-slate-300 hover:bg-white/10 hover:text-white"
                title="Open active instance folder (xdg-open)"
              >
                <FolderOpen className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                When Game Starts
              </span>
              <div className="grid grid-cols-3 gap-2">
                {([
                  { id: 'keep', label: 'Keep Open' },
                  { id: 'hide', label: 'Hide to Tray' },
                  { id: 'close', label: 'Close' },
                ] as const).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateSettings({ closeOnLaunch: opt.id })}
                    className={`ui-chip-radius border py-2 text-xs font-semibold transition ${
                      settings.closeOnLaunch === opt.id
                        ? 'border-[rgb(var(--accent-rgb))] bg-[rgb(var(--accent-rgb)/0.16)] text-white'
                        : 'border-white/10 bg-white/[0.03] text-slate-400 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
