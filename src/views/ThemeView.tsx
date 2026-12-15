import React, { useRef } from 'react';
import {
  Check,
  ImagePlus,
  Layers,
  Play,
  RotateCcw,
  Sparkles,
  Trash2,
  Zap,
} from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';
import { ACCENT_PRESETS } from '../data/defaults';
import type { ThemeMode } from '../types/launcher';

const MODES: Array<{ id: ThemeMode; name: string; desc: string; swatch: string }> = [
  {
    id: 'glass',
    name: 'Glassmorphism',
    desc: 'Frosted translucent panels with soft backdrop blur & ambient highlights.',
    swatch: 'from-white/20 via-white/5 to-transparent',
  },
  {
    id: 'cyberpunk',
    name: 'Cyberpunk Neon',
    desc: 'High-contrast obsidian surfaces, neon glow borders & subtle scanlines.',
    swatch: 'from-[rgb(var(--accent-rgb)/0.45)] via-slate-900 to-black',
  },
  {
    id: 'matte',
    name: 'Minimalist Matte',
    desc: 'Solid flat dark slate panels with zero blur for maximum clarity & focus.',
    swatch: 'from-slate-800 via-slate-900 to-slate-950',
  },
];

const RADIUS_PRESETS = [
  { label: 'Sharp', value: 2 },
  { label: 'Tactical', value: 8 },
  { label: 'Balanced', value: 14 },
  { label: 'Rounded', value: 22 },
];

export const ThemeView: React.FC = () => {
  const { theme, updateTheme, resetTheme, selectedProfile, pushToast } = useLauncher();
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleWallpaperUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      pushToast('Unsupported file', 'Choose a PNG, JPG, or WebP wallpaper image.', 'warn');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      updateTheme({ customWallpaper: String(reader.result) });
      pushToast('Custom wallpaper applied', file.name);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="view-enter relative z-10 h-full overflow-y-auto launcher-scroll px-6 py-6 lg:px-9">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="ui-title-glow text-2xl font-extrabold tracking-tight text-white">
              Appearance &amp; Theme Studio
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Every change updates buttons, borders, glows, particles, and surfaces across the entire launcher in real time.
            </p>
          </div>
          <button
            type="button"
            onClick={resetTheme}
            className="inline-flex items-center gap-1.5 ui-btn-radius border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/10"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Defaults
          </button>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Controls Column */}
          <div className="space-y-5 lg:col-span-7">
            {/* Accent Color Swatches */}
            <section className="ui-panel p-5">
              <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
                <Sparkles className="h-4 w-4 text-accent" />
                Accent Color
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                {ACCENT_PRESETS.map((preset) => {
                  const active = theme.accent === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => updateTheme({ accent: preset.id })}
                      className={`group flex flex-col items-center gap-2 ui-btn-radius border p-3 transition ${
                        active
                          ? 'border-white/50 bg-white/[0.1]'
                          : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.07]'
                      }`}
                      style={
                        active
                          ? {
                              boxShadow: `0 0 18px ${preset.hex}55`,
                              borderColor: preset.hex,
                            }
                          : undefined
                      }
                    >
                      <div
                        className="flex h-10 w-10 items-center justify-center rounded-full shadow-inner transition-transform group-hover:scale-105"
                        style={{
                          backgroundColor: preset.hex,
                          boxShadow: `0 0 16px ${preset.hex}88`,
                        }}
                      >
                        {active && <Check className="h-5 w-5 stroke-[3]" style={{ color: preset.contrast }} />}
                      </div>
                      <span className="text-[11px] font-bold leading-tight text-white">
                        {preset.name.split(' ')[0]}
                      </span>
                      <span className="font-mono text-[9px] text-slate-400">{preset.hex}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Visual Surface Mode */}
            <section className="ui-panel p-5">
              <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
                <Layers className="h-4 w-4 text-accent" />
                Visual Mode
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                {MODES.map((m) => {
                  const active = theme.mode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => updateTheme({ mode: m.id })}
                      className={`ui-btn-radius border p-3 text-left transition ${
                        active
                          ? 'accent-ring bg-[rgb(var(--accent-rgb)/0.14)]'
                          : 'border-white/10 bg-white/[0.03] hover:border-white/25'
                      }`}
                    >
                      <div
                        className={`mb-2.5 h-10 w-full ui-chip-radius border border-white/10 bg-gradient-to-br ${m.swatch}`}
                      />
                      <div className="flex items-center justify-between text-xs font-bold text-white">
                        <span>{m.name}</span>
                        {active && <Check className="h-3.5 w-3.5 text-accent" />}
                      </div>
                      <p className="mt-1 text-[11px] leading-snug text-slate-400">{m.desc}</p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Geometry, Blur & Atmosphere */}
            <section className="ui-panel space-y-5 p-5">
              {/* Border Radius */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    UI Border Radius
                  </span>
                  <span className="font-mono text-xs font-bold text-accent">{theme.radiusPx}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={24}
                  step={1}
                  value={theme.radiusPx}
                  onChange={(e) => updateTheme({ radiusPx: Number(e.target.value) })}
                  className="launcher-slider launcher-slider-filled w-full"
                />
                <div className="flex flex-wrap gap-2">
                  {RADIUS_PRESETS.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => updateTheme({ radiusPx: p.value })}
                      className={`ui-chip-radius border px-2.5 py-1 text-[11px] font-semibold transition ${
                        theme.radiusPx === p.value
                          ? 'border-[rgb(var(--accent-rgb))] bg-[rgb(var(--accent-rgb)/0.16)] text-white'
                          : 'border-white/10 bg-white/[0.03] text-slate-400 hover:text-white'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Glass Blur & Opacity */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-300">Backdrop Blur</span>
                    <span className="font-mono text-slate-400">{theme.blurPx}px</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={32}
                    value={theme.blurPx}
                    onChange={(e) => updateTheme({ blurPx: Number(e.target.value) })}
                    className="launcher-slider launcher-slider-filled w-full"
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-300">Panel Opacity</span>
                    <span className="font-mono text-slate-400">
                      {Math.round(theme.surfaceOpacity * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.35}
                    max={0.95}
                    step={0.05}
                    value={theme.surfaceOpacity}
                    onChange={(e) => updateTheme({ surfaceOpacity: Number(e.target.value) })}
                    className="launcher-slider launcher-slider-filled w-full"
                  />
                </div>
              </div>

              {/* Animated Particles Toggle */}
              <div className="flex items-center justify-between ui-btn-radius border border-white/10 bg-white/[0.03] px-3.5 py-3">
                <div>
                  <div className="text-xs font-bold text-white">Animated Floating Particles</div>
                  <div className="text-[11px] text-slate-400">
                    Subtle voxel embers tinted with your active accent color.
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={theme.particlesEnabled}
                  onClick={() => updateTheme({ particlesEnabled: !theme.particlesEnabled })}
                  className={`relative h-6 w-11 rounded-full transition-colors ${
                    theme.particlesEnabled ? 'bg-accent' : 'bg-white/15'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                      theme.particlesEnabled ? 'translate-x-5' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>
            </section>
          </div>

          {/* Right Column: Live Preview & Custom Wallpaper Upload */}
          <div className="space-y-5 lg:col-span-5">
            {/* Live Component Preview */}
            <div className="ui-panel overflow-hidden p-5">
              <div className="mb-3 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-300">
                <span>Live UI Preview</span>
                <span className="font-mono text-[10px] text-accent">
                  {theme.mode} • {theme.radiusPx}px
                </span>
              </div>

              <div className="relative overflow-hidden ui-btn-radius border border-white/10 p-4">
                <img
                  src={theme.customWallpaper ?? selectedProfile.wallpaper}
                  alt=""
                  className="absolute inset-0 h-full w-full object-cover opacity-55"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/30" />

                <div className="relative z-10 space-y-3">
                  <div className="ui-card p-3">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[rgb(var(--accent-rgb)/0.2)] px-2 py-0.5 font-mono text-[10px] font-bold text-accent">
                        <Zap className="h-3 w-3" /> Fabric 1.21.4
                      </span>
                      <span className="font-mono text-[10px] text-slate-300">342 FPS</span>
                    </div>
                    <div className="mt-2 text-sm font-extrabold text-white">
                      Sample Launcher Card
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-300">
                      Borders, blur, and glows update instantly.
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      className="accent-glow play-btn-sheen relative inline-flex flex-1 items-center justify-center gap-2 overflow-hidden ui-btn-radius py-2.5 text-xs font-extrabold uppercase tracking-wider"
                      style={{
                        backgroundColor: 'rgb(var(--accent-rgb))',
                        color: 'var(--accent-contrast)',
                      }}
                    >
                      <Play className="h-3.5 w-3.5 fill-current" /> Play
                    </button>
                    <button
                      type="button"
                      className="ui-btn-radius border border-white/20 bg-black/50 px-3 py-2.5 text-xs font-semibold text-white backdrop-blur-md"
                    >
                      Options
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Custom Wallpaper Upload */}
            <div className="ui-panel space-y-3 p-5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
                <ImagePlus className="h-4 w-4 text-accent" />
                Custom Wallpaper
              </div>
              <p className="text-xs text-slate-400">
                Override the automatic per-profile shader wallpaper with your own screenshot or artwork.
              </p>

              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handleWallpaperUpload}
                className="hidden"
              />

              <div className="relative h-32 overflow-hidden ui-btn-radius border border-white/10 bg-black/40">
                <img
                  src={theme.customWallpaper ?? selectedProfile.wallpaper}
                  alt="Active backdrop"
                  className="h-full w-full object-cover"
                />
                <span className="absolute bottom-2 left-2 rounded bg-black/70 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-md">
                  {theme.customWallpaper ? 'Custom Wallpaper Active' : `Dynamic: ${selectedProfile.name}`}
                </span>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex flex-1 items-center justify-center gap-2 ui-btn-radius border border-[rgb(var(--accent-rgb)/0.6)] bg-[rgb(var(--accent-rgb)/0.14)] px-3 py-2 text-xs font-bold text-white transition hover:bg-[rgb(var(--accent-rgb)/0.25)]"
                >
                  <ImagePlus className="h-3.5 w-3.5 text-accent" /> Upload Wallpaper
                </button>
                {theme.customWallpaper && (
                  <button
                    type="button"
                    onClick={() => {
                      updateTheme({ customWallpaper: null });
                      pushToast('Wallpaper restored', 'Switched back to dynamic profile shaders', 'info');
                    }}
                    className="inline-flex items-center justify-center gap-1.5 ui-btn-radius border border-white/15 bg-white/[0.05] px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-rose-500/20 hover:text-rose-200"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Clear
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
