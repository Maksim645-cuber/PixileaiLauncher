import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Eye,
  Pause,
  Play,
  RotateCw,
  Shield,
  Sparkles,
  Upload,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';
import { Skin3DViewer, type SkinPose } from '../components/Skin3DViewer';
import { generateCapeUrl, generateHeadAvatarUrl, sliceUploadedSkin } from '../utils/skinTextures';

export const SkinsView: React.FC = () => {
  const {
    skins,
    capes,
    activeSkin,
    activeCape,
    activeAccount,
    customHeadMap,
    equipSkin,
    equipCape,
    registerCustomSkin,
    pushToast,
  } = useLauncher();

  const [model, setModel] = useState<'classic' | 'slim'>(activeSkin.model);

  useEffect(() => {
    setModel(activeSkin.model);
  }, [activeSkin.id, activeSkin.model]);
  const [pose, setPose] = useState<SkinPose>('idle');
  const [autoRotate, setAutoRotate] = useState(true);
  const [showOuter, setShowOuter] = useState(true);
  const [showCape, setShowCape] = useState(true);
  const [zoom, setZoom] = useState(1.05);
  const [wardrobeTab, setWardrobeTab] = useState<'skins' | 'capes'>('skins');
  const fileRef = useRef<HTMLInputElement | null>(null);

  const capePreviews = useMemo(
    () =>
      Object.fromEntries(
        capes.map((c) => [c.id, c.pattern === 'none' ? '' : generateCapeUrl(c)]),
      ),
    [capes],
  );

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.includes('png') && !file.name.toLowerCase().endsWith('.png')) {
      pushToast('Invalid skin file', 'Upload a standard 64×64 Minecraft .png skin.', 'warn');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result);
      try {
        const sliced = await sliceUploadedSkin(dataUrl);
        registerCustomSkin(file.name, dataUrl, sliced.headUrl, model);
      } catch {
        pushToast('Could not parse skin', 'Try a valid 64×64 or 64×32 skin texture.', 'warn');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="view-enter relative z-10 h-full overflow-y-auto launcher-scroll px-6 py-6 lg:px-9">
      <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-12">
        {/* Left: Interactive 3D Viewport */}
        <div className="flex flex-col ui-panel overflow-hidden lg:col-span-5">
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
            <div>
              <div className="text-sm font-bold text-white">{activeSkin.name}</div>
              <div className="font-mono text-[10px] text-slate-400">
                {activeAccount.username} • {model === 'slim' ? 'Slim (3px Alex)' : 'Classic (4px Steve)'}
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-[rgb(var(--accent-rgb)/0.16)] px-2 py-0.5 text-[10px] font-semibold text-accent">
              <RotateCw className="h-3 w-3" /> Drag to Orbit
            </span>
          </div>

          {/* 3D Canvas Stage */}
          <div className="relative h-[400px] w-full bg-[radial-gradient(circle_at_50%_40%,rgb(var(--accent-rgb)/0.14)_0%,rgba(8,11,17,0.85)_68%)]">
            <Skin3DViewer
              skin={activeSkin}
              cape={activeCape}
              model={model}
              pose={pose}
              autoRotate={autoRotate}
              showOuterLayer={showOuter}
              showCape={showCape}
              zoom={zoom}
            />

            {/* Floating Bottom Viewport Controls */}
            <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 ui-panel-strong px-3 py-2">
              <div className="flex items-center gap-1">
                {(['idle', 'walk', 'wave'] as SkinPose[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPose(p)}
                    className={`rounded px-2.5 py-1 text-[11px] font-semibold capitalize transition ${
                      pose === p
                        ? 'bg-accent text-[var(--accent-contrast)]'
                        : 'text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.1).toFixed(2))))}
                  className="rounded p-1 text-slate-300 hover:bg-white/10 hover:text-white"
                  title="Zoom out"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(1.3, Number((z + 0.1).toFixed(2))))}
                  className="rounded p-1 text-slate-300 hover:bg-white/10 hover:text-white"
                  title="Zoom in"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setAutoRotate((r) => !r)}
                  className={`rounded p-1 transition ${
                    autoRotate ? 'bg-[rgb(var(--accent-rgb)/0.2)] text-accent' : 'text-slate-400 hover:bg-white/10'
                  }`}
                  title={autoRotate ? 'Pause orbit' : 'Auto-rotate'}
                >
                  {autoRotate ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>
          </div>

          {/* Model & Layer Toggles */}
          <div className="grid grid-cols-3 gap-2 border-t border-white/10 p-3">
            <button
              type="button"
              onClick={() => setModel((m) => (m === 'classic' ? 'slim' : 'classic'))}
              className="flex items-center justify-center gap-1.5 ui-chip-radius border border-white/10 bg-white/[0.04] px-2 py-2 text-[11px] font-semibold text-slate-200 hover:border-white/25"
            >
              {model === 'classic' ? 'Classic Arms' : 'Slim Arms'}
            </button>
            <button
              type="button"
              onClick={() => setShowOuter((v) => !v)}
              className={`flex items-center justify-center gap-1.5 ui-chip-radius border px-2 py-2 text-[11px] font-semibold transition ${
                showOuter
                  ? 'border-[rgb(var(--accent-rgb)/0.6)] bg-[rgb(var(--accent-rgb)/0.14)] text-white'
                  : 'border-white/10 bg-white/[0.03] text-slate-400'
              }`}
            >
              <Eye className="h-3 w-3" /> Hat Layer
            </button>
            <button
              type="button"
              onClick={() => setShowCape((v) => !v)}
              className={`flex items-center justify-center gap-1.5 ui-chip-radius border px-2 py-2 text-[11px] font-semibold transition ${
                showCape
                  ? 'border-[rgb(var(--accent-rgb)/0.6)] bg-[rgb(var(--accent-rgb)/0.14)] text-white'
                  : 'border-white/10 bg-white/[0.03] text-slate-400'
              }`}
            >
              <Shield className="h-3 w-3" /> Cape
            </button>
          </div>
        </div>

        {/* Right: Wardrobe & Upload */}
        <div className="flex flex-col space-y-5 lg:col-span-7">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="ui-title-glow text-2xl font-extrabold tracking-tight text-white">
                Skin &amp; Cape Studio
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Inspect your 3D avatar, switch wardrobe presets, or import any 64×64 Minecraft PNG skin.
              </p>
            </div>
            <div>
              <input
                ref={fileRef}
                type="file"
                accept="image/png"
                onChange={handleUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-2 ui-btn-radius border border-[rgb(var(--accent-rgb)/0.6)] bg-[rgb(var(--accent-rgb)/0.15)] px-4 py-2 text-xs font-bold text-white transition hover:bg-[rgb(var(--accent-rgb)/0.26)]"
              >
                <Upload className="h-3.5 w-3.5 text-accent" /> Upload .PNG Skin
              </button>
            </div>
          </div>

          {/* Wardrobe Switcher Tabs */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setWardrobeTab('skins')}
              className={`inline-flex items-center gap-2 ui-btn-radius border px-4 py-2 text-xs font-bold transition ${
                wardrobeTab === 'skins'
                  ? 'border-[rgb(var(--accent-rgb))] bg-[rgb(var(--accent-rgb)/0.18)] text-white'
                  : 'border-white/10 bg-white/[0.03] text-slate-400 hover:text-white'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" /> Skins ({skins.length})
            </button>
            <button
              type="button"
              onClick={() => setWardrobeTab('capes')}
              className={`inline-flex items-center gap-2 ui-btn-radius border px-4 py-2 text-xs font-bold transition ${
                wardrobeTab === 'capes'
                  ? 'border-[rgb(var(--accent-rgb))] bg-[rgb(var(--accent-rgb)/0.18)] text-white'
                  : 'border-white/10 bg-white/[0.03] text-slate-400 hover:text-white'
              }`}
            >
              <Shield className="h-3.5 w-3.5" /> Capes ({capes.length})
            </button>
          </div>

          {/* Wardrobe Grid */}
          {wardrobeTab === 'skins' ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {skins.map((skin) => {
                const equipped = skin.id === activeSkin.id;
                const headUrl = customHeadMap[skin.id] ?? generateHeadAvatarUrl(skin);
                return (
                  <button
                    key={skin.id}
                    type="button"
                    onClick={() => {
                      equipSkin(skin.id, skin.customDataUrl);
                      setModel(skin.model);
                    }}
                    className={`ui-card relative flex flex-col items-center gap-3 p-4 text-center ${
                      equipped ? 'accent-ring' : ''
                    }`}
                  >
                    {equipped && (
                      <span
                        className="absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full"
                        style={{
                          backgroundColor: 'rgb(var(--accent-rgb))',
                          color: 'var(--accent-contrast)',
                        }}
                      >
                        <Check className="h-3 w-3 stroke-[3]" />
                      </span>
                    )}
                    <div className="relative flex h-20 w-20 items-center justify-center ui-chip-radius border border-white/10 bg-black/40">
                      <img
                        src={headUrl}
                        alt={skin.name}
                        className="pixelated h-14 w-14 rounded shadow-lg"
                      />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white">{skin.name}</div>
                      <div className="mt-0.5 flex items-center justify-center gap-1.5 text-[10px] text-slate-400">
                        <span>{skin.tag}</span>
                        <span>•</span>
                        <span className="capitalize">{skin.model}</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {capes.map((cape) => {
                const equipped = cape.id === activeCape.id;
                const url = capePreviews[cape.id];
                return (
                  <button
                    key={cape.id}
                    type="button"
                    onClick={() => equipCape(cape.id)}
                    className={`ui-card relative flex flex-col items-center gap-3 p-4 text-center ${
                      equipped ? 'accent-ring' : ''
                    }`}
                  >
                    {equipped && (
                      <span
                        className="absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full"
                        style={{
                          backgroundColor: 'rgb(var(--accent-rgb))',
                          color: 'var(--accent-contrast)',
                        }}
                      >
                        <Check className="h-3 w-3 stroke-[3]" />
                      </span>
                    )}
                    <div className="flex h-24 w-20 items-center justify-center ui-chip-radius border border-white/10 bg-black/35">
                      {url ? (
                        <img
                          src={url}
                          alt={cape.name}
                          className="pixelated h-20 w-12 rounded-[2px] shadow-lg"
                        />
                      ) : (
                        <span className="text-[11px] font-medium text-slate-500">None</span>
                      )}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white">{cape.name}</div>
                      <div className="mt-0.5 text-[10px] text-slate-400">{cape.rarity}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Equip Info Banner */}
          <div className="ui-panel flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs text-slate-300">
            <div>
              Active selection syncs automatically with your top bar avatar for{' '}
              <span className="font-semibold text-white">{activeAccount.username}</span>.
            </div>
            <span className="font-mono text-[10px] uppercase text-accent">Synced Live</span>
          </div>
        </div>
      </div>
    </div>
  );
};
