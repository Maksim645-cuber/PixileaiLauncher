import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Clock,
  Cpu,
  Gauge,
  Layers,
  Loader2,
  Play,
  SlidersHorizontal,
  Sparkles,
  Square,
  Terminal,
  Zap,
} from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';
import { getRamZone, NEWS_ITEMS } from '../data/defaults';
import { RamOptimizer } from '../components/RamOptimizer';
import type { ModLoader } from '../types/launcher';

function loaderAccent(loader: ModLoader): string {
  switch (loader) {
    case 'Vanilla':
      return '#F59E0B';
    case 'Fabric':
      return '#38BDF8';
    case 'Forge':
      return '#A855F7';
    case 'Custom':
      return '#10B981';
  }
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const PlayView: React.FC = () => {
  const {
    isNative,
    profiles,
    selectedProfile,
    selectProfile,
    addons,
    toggleEnableAddon,
    settings,
    effectiveEstimatedFps,
    launch,
    startLaunch,
    stopLaunch,
    setConsoleOpen,
    setActiveTab,
    openInstanceDir,
    pushToast,
  } = useLauncher();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [ramPopoverOpen, setRamPopoverOpen] = useState(false);
  const ramPopRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (ramPopRef.current && !ramPopRef.current.contains(e.target as Node)) {
        setRamPopoverOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const installedShaders = useMemo(
    () => addons.filter((a) => a.category === 'shader' && a.installed),
    [addons],
  );
  const installedPacks = useMemo(
    () => addons.filter((a) => a.category === 'resourcepack' && a.installed),
    [addons],
  );
  const installedMods = useMemo(
    () => addons.filter((a) => a.category === 'mod' && a.installed),
    [addons],
  );

  const activeShader = installedShaders.find((s) => s.enabled);
  const ramZone = getRamZone(settings.ramGb);
  const isLaunching = launch.phase !== 'idle' && launch.phase !== 'running';
  const isRunning = launch.phase === 'running';
  const currentFps = launch.fpsHistory[launch.fpsHistory.length - 1] ?? effectiveEstimatedFps;

  // Mini SVG sparkline path for running FPS telemetry
  const sparkPath = useMemo(() => {
    const pts = launch.fpsHistory;
    if (pts.length < 2) return '';
    const min = Math.min(...pts) - 10;
    const max = Math.max(...pts) + 10;
    const span = Math.max(1, max - min);
    return pts
      .map((val, idx) => {
        const x = (idx / (pts.length - 1)) * 112;
        const y = 26 - ((val - min) / span) * 22;
        return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [launch.fpsHistory]);

  return (
    <div className="view-enter relative z-10 flex h-full flex-col justify-between overflow-y-auto launcher-scroll px-6 pb-5 pt-6 lg:px-9 lg:pt-8">
      {/* Upper Hero Content */}
      <div className="flex flex-col justify-between gap-6">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="max-w-xl space-y-4">
            {/* Loader + Version + Shader Pills */}
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider"
                style={{
                  borderColor: `${loaderAccent(selectedProfile.loader)}66`,
                  backgroundColor: `${loaderAccent(selectedProfile.loader)}20`,
                  color: loaderAccent(selectedProfile.loader),
                }}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: loaderAccent(selectedProfile.loader) }}
                />
                {selectedProfile.loader}
              </span>
              <span className="rounded-full border border-white/15 bg-black/40 px-2.5 py-1 font-mono text-[11px] font-semibold text-white backdrop-blur-md">
                MC {selectedProfile.mcVersion}
              </span>
              {settings.aikarFlags && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[rgb(var(--accent-rgb)/0.45)] bg-[rgb(var(--accent-rgb)/0.14)] px-2.5 py-1 font-mono text-[10px] font-semibold text-accent">
                  <Zap className="h-3 w-3" /> Aikar&apos;s Flags
                </span>
              )}
            </div>

            {/* Hero Instance Title */}
            <div>
              <h1 className="ui-title-glow text-3xl font-extrabold tracking-tight text-white drop-shadow-md sm:text-4xl lg:text-5xl">
                {selectedProfile.name}
              </h1>
              <p className="mt-2 max-w-lg text-sm leading-relaxed text-slate-300/95">
                {selectedProfile.subtitle}
              </p>
            </div>

            {/* Compact Telemetry Metrics */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <div className="ui-card flex items-center gap-2 px-3 py-1.5 text-xs">
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                <span className="text-slate-400">Played</span>
                <span className="font-mono font-semibold text-white">
                  {selectedProfile.hoursPlayed.toFixed(1)}h
                </span>
              </div>
              <div className="ui-card flex items-center gap-2 px-3 py-1.5 text-xs">
                <Gauge className="h-3.5 w-3.5 text-accent" />
                <span className="text-slate-400">Est.</span>
                <span className="font-mono font-semibold text-white">{effectiveEstimatedFps} FPS</span>
              </div>
              <div className="ui-card flex items-center gap-2 px-3 py-1.5 text-xs">
                <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                <span className="text-slate-400">Shader</span>
                <span className="font-medium text-white">
                  {activeShader ? activeShader.name.split(' ')[0] : 'Off'}
                </span>
              </div>
            </div>
          </div>

          {/* Subtle Right-Side News Strip (xl+) keeps shader art prominent */}
          <div className="hidden w-64 shrink-0 space-y-2 xl:block">
            <div className="flex items-center justify-between px-1">
              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-300/80">
                Launcher Feed
              </span>
              <span className="font-mono text-[10px] text-slate-400">LIVE</span>
            </div>
            {NEWS_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => pushToast(item.title, `${item.tag} • ${item.date}`, 'info')}
                className="ui-card block w-full px-3 py-2 text-left hover:translate-x-[-2px]"
              >
                <div className="flex items-center justify-between text-[9px] font-semibold uppercase tracking-wider">
                  <span className="text-accent">{item.tag}</span>
                  <span className="font-mono text-slate-400">{item.date}</span>
                </div>
                <div className="mt-0.5 text-xs font-medium leading-snug text-slate-100">
                  {item.title}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Smart Profile Switcher Cards */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-300">
              <Layers className="h-3.5 w-3.5 text-accent" />
              Quick Switch Profiles
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('profiles')}
              className="text-xs font-medium text-slate-300 transition hover:text-accent"
            >
              Manage all ({profiles.length}) →
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {profiles.slice(0, 4).map((profile) => {
              const isSelected = profile.id === selectedProfile.id;
              const badgeColor = loaderAccent(profile.loader);
              return (
                <button
                  key={profile.id}
                  type="button"
                  onClick={() => selectProfile(profile.id)}
                  className={`group ui-card relative overflow-hidden p-2.5 text-left ${
                    isSelected ? 'accent-ring' : ''
                  }`}
                >
                  {/* Mini shader backdrop strip */}
                  <div className="relative h-20 w-full overflow-hidden ui-chip-radius bg-slate-900">
                    <img
                      src={profile.wallpaper}
                      alt={profile.name}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                    <div className="absolute left-2 top-2 flex items-center gap-1.5">
                      <span
                        className="rounded px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white backdrop-blur-md"
                        style={{
                          backgroundColor: `${badgeColor}38`,
                          border: `1px solid ${badgeColor}88`,
                        }}
                      >
                        {profile.loader}
                      </span>
                    </div>
                    <span className="absolute right-2 top-2 rounded bg-black/55 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white backdrop-blur-md">
                      {profile.mcVersion}
                    </span>
                    <div className="absolute bottom-1.5 left-2 right-2 flex items-center justify-between">
                      <span className="truncate text-xs font-bold text-white drop-shadow">
                        {profile.name}
                      </span>
                    </div>
                  </div>

                  {/* Metadata row */}
                  <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                    <span className="truncate">{profile.lastPlayed}</span>
                    <span className="font-mono text-slate-200">{profile.hoursPlayed.toFixed(1)}h</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Launch Zone: Collapsible Pre-Launch Drawer + Tactile PLAY Dock */}
      <div className="mt-5 space-y-2.5">
        {/* Pre-Launch Quick Mod/Shader Toggle Drawer */}
        <div className="ui-panel overflow-hidden">
          <button
            type="button"
            onClick={() => setDrawerOpen((o) => !o)}
            className="flex w-full items-center justify-between px-4 py-2.5 text-left transition hover:bg-white/[0.03]"
          >
            <div className="flex flex-wrap items-center gap-2.5">
              <SlidersHorizontal className="h-3.5 w-3.5 text-accent" />
              <span className="text-xs font-bold text-white">Pre-Launch Quick Mod &amp; Shader Toggle</span>
              <span className="rounded-full bg-white/10 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                Shader: {activeShader ? activeShader.name.split(' ')[0] : 'None'}
              </span>
              <span className="hidden rounded-full bg-white/10 px-2 py-0.5 font-mono text-[10px] text-slate-300 sm:inline">
                {installedPacks.filter((p) => p.enabled).length} packs •{' '}
                {installedMods.filter((m) => m.enabled).length} core mods ON
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
              <span>{drawerOpen ? 'Hide' : 'Configure'}</span>
              {drawerOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
            </div>
          </button>

          {drawerOpen && (
            <div className="view-enter grid gap-4 border-t border-white/10 bg-black/25 p-4 md:grid-cols-3">
              {/* Shaders (mutually exclusive) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <span>Shaders (pick one)</span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('hub')}
                    className="text-accent hover:underline"
                  >
                    + Browse
                  </button>
                </div>
                <div className="space-y-1.5">
                  {installedShaders.length === 0 ? (
                    <div className="ui-chip-radius border border-dashed border-white/15 px-3 py-2 text-[11px] text-slate-400">
                      No shaders installed.{' '}
                      <button
                        type="button"
                        onClick={() => setActiveTab('hub')}
                        className="font-semibold text-accent hover:underline"
                      >
                        Install from Hub
                      </button>
                    </div>
                  ) : (
                    installedShaders.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleEnableAddon(item.id)}
                        className={`flex w-full items-center justify-between ui-chip-radius border px-2.5 py-1.5 text-xs transition ${
                          item.enabled
                            ? 'border-[rgb(var(--accent-rgb)/0.65)] bg-[rgb(var(--accent-rgb)/0.16)] text-white'
                            : 'border-white/10 bg-white/[0.03] text-slate-400 hover:bg-white/[0.07]'
                        }`}
                      >
                        <span className="truncate font-medium">{item.name}</span>
                        <span
                          className={`ml-2 rounded px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                            item.enabled ? 'bg-accent text-[var(--accent-contrast)]' : 'bg-white/10 text-slate-400'
                          }`}
                        >
                          {item.enabled ? 'ON' : 'OFF'}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </div>

              {/* Resource Packs */}
              <div className="space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Resource Packs
                </div>
                <div className="space-y-1.5">
                  {installedPacks.length === 0 ? (
                    <div className="ui-chip-radius border border-dashed border-white/15 px-3 py-2 text-[11px] text-slate-400">
                      No resource packs installed.
                    </div>
                  ) : (
                    installedPacks.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleEnableAddon(item.id)}
                        className={`flex w-full items-center justify-between ui-chip-radius border px-2.5 py-1.5 text-xs transition ${
                          item.enabled
                            ? 'border-[rgb(var(--accent-rgb)/0.65)] bg-[rgb(var(--accent-rgb)/0.16)] text-white'
                            : 'border-white/10 bg-white/[0.03] text-slate-400 hover:bg-white/[0.07]'
                        }`}
                      >
                        <span className="truncate font-medium">{item.name}</span>
                        <span
                          className={`ml-2 rounded px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                            item.enabled ? 'bg-accent text-[var(--accent-contrast)]' : 'bg-white/10 text-slate-400'
                          }`}
                        >
                          {item.enabled ? 'ON' : 'OFF'}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </div>

              {/* Core Performance Mods */}
              <div className="space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Performance Mods
                </div>
                <div className="space-y-1.5">
                  {installedMods.length === 0 ? (
                    <div className="ui-chip-radius border border-dashed border-white/15 px-3 py-2 text-[11px] text-slate-400">
                      No performance mods installed.
                    </div>
                  ) : (
                    installedMods.slice(0, 3).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleEnableAddon(item.id)}
                        className={`flex w-full items-center justify-between ui-chip-radius border px-2.5 py-1.5 text-xs transition ${
                          item.enabled
                            ? 'border-[rgb(var(--accent-rgb)/0.65)] bg-[rgb(var(--accent-rgb)/0.16)] text-white'
                            : 'border-white/10 bg-white/[0.03] text-slate-400 hover:bg-white/[0.07]'
                        }`}
                      >
                        <span className="truncate font-medium">{item.name}</span>
                        <span
                          className={`ml-2 rounded px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                            item.enabled ? 'bg-accent text-[var(--accent-contrast)]' : 'bg-white/10 text-slate-400'
                          }`}
                        >
                          {item.enabled ? 'ON' : 'OFF'}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Main Tactile PLAY Launch Dock */}
        <div className="ui-panel-strong flex flex-col gap-3 px-4 py-3.5 md:flex-row md:items-center md:justify-between">
          {/* Left Instance Quick Controls */}
          <div className="flex flex-wrap items-center gap-3">
            <img
              src={selectedProfile.wallpaper}
              alt=""
              className="hidden h-12 w-16 ui-chip-radius border border-white/15 object-cover sm:block"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-bold text-white">{selectedProfile.name}</span>
                <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-slate-200">
                  {selectedProfile.mcVersion}
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                {/* Inline Quick RAM Optimizer Trigger */}
                <div ref={ramPopRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setRamPopoverOpen((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/[0.05] px-2 py-0.5 font-mono text-[11px] font-semibold text-white transition hover:border-[rgb(var(--accent-rgb)/0.6)]"
                  >
                    <Cpu className="h-3 w-3" style={{ color: ramZone.color }} />
                    {settings.ramGb} GB RAM
                  </button>
                  {ramPopoverOpen && (
                    <div className="ui-panel-strong absolute bottom-9 left-0 z-50 w-80 p-4 shadow-2xl sm:w-[400px]">
                      <RamOptimizer compact />
                    </div>
                  )}
                </div>

                <span className="text-slate-600">•</span>
                <span className="font-mono text-[11px]">
                  {settings.resolutionWidth}×{settings.resolutionHeight}
                </span>
                <button
                  type="button"
                  onClick={() => setConsoleOpen(true)}
                  className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-slate-400 transition hover:bg-white/10 hover:text-white"
                >
                  <Terminal className="h-3 w-3" /> Log
                </button>
                <button
                  type="button"
                  onClick={() => void openInstanceDir(selectedProfile.id)}
                  className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-slate-400 transition hover:bg-white/10 hover:text-white"
                  title="Open instance folder (xdg-open)"
                >
                  {isNative ? 'xdg-open' : 'Folder'}
                </button>
              </div>
            </div>
          </div>

          {/* Right Action Area: Idle PLAY | Launching Progress Bar | Running Telemetry */}
          <div className="flex items-center justify-end gap-3 md:min-w-[330px]">
            {isLaunching ? (
              <div className="w-full space-y-2 md:w-[340px]">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 font-semibold text-white">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" />
                    <span className="truncate">{launch.label}</span>
                  </div>
                  <span className="font-mono font-bold text-accent">{launch.progress}%</span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full border border-white/10 bg-black/50">
                  <div
                    className="h-full rounded-full transition-all duration-700 ease-out"
                    style={{
                      width: `${launch.progress}%`,
                      background:
                        'linear-gradient(90deg, rgb(var(--accent-rgb) / 0.7), rgb(var(--accent-rgb)))',
                      boxShadow: '0 0 18px rgb(var(--accent-rgb) / 0.8)',
                    }}
                  />
                </div>
                <div className="truncate font-mono text-[10px] text-slate-400">{launch.detail}</div>
              </div>
            ) : isRunning ? (
              <div className="flex w-full flex-wrap items-center justify-between gap-3 md:w-auto md:justify-end">
                <div className="flex items-center gap-3 ui-btn-radius border border-emerald-500/35 bg-emerald-500/10 px-3 py-1.5">
                  <div>
                    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      {launch.mode === 'jvm_probe'
                        ? 'JVM Probe'
                        : launch.mode === 'simulated'
                          ? 'Preview Sim'
                          : 'Running'}{' '}
                      • {formatDuration(launch.elapsedSeconds)}
                      {launch.pid ? ` • PID ${launch.pid}` : ''}
                    </div>
                    <div className="font-mono text-xs font-bold text-white">
                      {currentFps} FPS{' '}
                      <span className="text-[10px] font-normal text-slate-400">
                        • {launch.liveRamUsedGb}/{settings.ramGb}GB
                      </span>
                    </div>
                  </div>
                  {sparkPath && (
                    <svg width="112" height="28" className="hidden overflow-visible sm:block">
                      <path
                        d={sparkPath}
                        fill="none"
                        stroke="rgb(var(--accent-rgb))"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </div>
                <button
                  type="button"
                  onClick={stopLaunch}
                  className="inline-flex h-12 items-center justify-center gap-2 ui-btn-radius border border-rose-500/50 bg-rose-500/20 px-5 text-sm font-bold text-rose-200 transition hover:bg-rose-500 hover:text-white"
                >
                  <Square className="h-3.5 w-3.5 fill-current" /> STOP
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => startLaunch(selectedProfile.id)}
                className="play-btn-sheen accent-glow group relative inline-flex h-[54px] w-full items-center justify-center gap-3 overflow-hidden ui-btn-radius px-10 text-base font-extrabold uppercase tracking-[0.16em] transition-all duration-200 hover:-translate-y-0.5 hover:brightness-110 active:translate-y-0 active:scale-[0.985] md:w-auto md:min-w-[230px]"
                style={{
                  background:
                    'linear-gradient(135deg, rgb(var(--accent-rgb)) 0%, rgb(var(--accent-rgb) / 0.78) 100%)',
                  color: 'var(--accent-contrast)',
                }}
              >
                <Play className="h-5 w-5 fill-current transition-transform group-hover:scale-110" />
                <span>Play</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
