import React, { useEffect, useState } from 'react';
import { FolderPlus, Power, RefreshCw, UserPlus, X } from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';
import type { ModLoader, Profile } from '../types/launcher';

const WALLPAPER_OPTIONS = [
  { label: 'Cherry Dawn', path: '/wallpapers/fabric-cherry.png' },
  { label: 'Golden Lake', path: '/wallpapers/vanilla-sunset.png' },
  { label: 'Sky Citadel', path: '/wallpapers/forge-citadel.png' },
  { label: 'Crystal Portal', path: '/wallpapers/custom-nether.png' },
];

const MC_VERSIONS = ['1.21.4', '1.21.1', '1.20.4', '1.20.1', '1.19.4'];

interface ProfileModalProps {
  open: boolean;
  editing: Profile | null;
  onClose: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({ open, editing, onClose }) => {
  const { createProfile, updateProfile, javaRuntimes } = useLauncher();
  const [name, setName] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [loader, setLoader] = useState<ModLoader>('Fabric');
  const [mcVersion, setMcVersion] = useState('1.21.4');
  const [ramGb, setRamGb] = useState(6);
  const [wallpaper, setWallpaper] = useState(WALLPAPER_OPTIONS[0].path);
  const [javaPath, setJavaPath] = useState('');
  const [customJarPath, setCustomJarPath] = useState('');

  useEffect(() => {
    if (editing) {
      setName(editing.name);
      setSubtitle(editing.subtitle);
      setLoader(editing.loader);
      setMcVersion(editing.mcVersion);
      setRamGb(editing.ramGb);
      setWallpaper(editing.wallpaper);
      setJavaPath(editing.javaPath ?? '');
      setCustomJarPath(editing.customJarPath ?? '');
    } else {
      setName('');
      setSubtitle('Custom optimized profile ready for launch');
      setLoader('Fabric');
      setMcVersion('1.21.4');
      setRamGb(6);
      setWallpaper(WALLPAPER_OPTIONS[0].path);
      setJavaPath('');
      setCustomJarPath('');
    }
  }, [editing, open]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim() || `${loader} ${mcVersion}`;
    const loaderVersion =
      loader === 'Vanilla'
        ? 'Official'
        : loader === 'Fabric'
          ? '0.16.10'
          : loader === 'Forge'
            ? '47.3.12'
            : 'NeoForge 21.1';

    if (editing) {
      updateProfile(editing.id, {
        name: cleanName,
        subtitle: subtitle.trim() || editing.subtitle,
        loader,
        mcVersion,
        loaderVersion,
        ramGb,
        wallpaper,
        javaPath: javaPath.trim() || undefined,
        customJarPath: customJarPath.trim() || undefined,
      });
    } else {
      createProfile({
        name: cleanName,
        subtitle: subtitle.trim() || 'Custom Minecraft instance',
        loader,
        mcVersion,
        loaderVersion,
        wallpaper,
        lastPlayed: 'Never',
        hoursPlayed: 0,
        ramGb,
        estimatedFps: loader === 'Fabric' ? 310 : loader === 'Vanilla' ? 210 : 145,
        modCount: loader === 'Vanilla' ? 0 : loader === 'Fabric' ? 24 : 85,
        accentHint: '#10B981',
        javaPath: javaPath.trim() || undefined,
        customJarPath: customJarPath.trim() || undefined,
      });
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
      <form
        onSubmit={handleSubmit}
        className="view-enter ui-panel-strong w-full max-w-lg overflow-hidden shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <FolderPlus className="h-4 w-4 text-accent" />
            <h3 className="text-sm font-bold text-white">
              {editing ? 'Edit Instance' : 'Create New Instance'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Instance Name
              </span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Survival Shaders"
                className="w-full ui-btn-radius border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-white outline-none focus:border-[rgb(var(--accent-rgb))]"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Minecraft Version
              </span>
              <select
                value={mcVersion}
                onChange={(e) => setMcVersion(e.target.value)}
                className="w-full ui-btn-radius border border-white/10 bg-[#0D1119] px-3 py-2 font-mono text-sm text-white outline-none focus:border-[rgb(var(--accent-rgb))]"
              >
                {MC_VERSIONS.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Description
            </span>
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              className="w-full ui-btn-radius border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-white outline-none focus:border-[rgb(var(--accent-rgb))]"
            />
          </label>

          <div className="space-y-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Mod Loader
            </span>
            <div className="grid grid-cols-4 gap-2">
              {(['Vanilla', 'Fabric', 'Forge', 'Custom'] as ModLoader[]).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLoader(l)}
                  className={`ui-btn-radius border px-2 py-2 text-xs font-semibold transition ${
                    loader === l
                      ? 'border-[rgb(var(--accent-rgb))] bg-[rgb(var(--accent-rgb)/0.18)] text-white'
                      : 'border-white/10 bg-white/[0.03] text-slate-400 hover:bg-white/[0.07] hover:text-white'
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Profile RAM Override
              </span>
              <span className="font-mono text-xs font-bold text-accent">{ramGb} GB</span>
            </div>
            <input
              type="range"
              min={2}
              max={16}
              value={ramGb}
              onChange={(e) => setRamGb(Number(e.target.value))}
              className="launcher-slider launcher-slider-filled w-full"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Java Override (optional)
              </span>
              <input
                type="text"
                list="profile-java-options"
                value={javaPath}
                onChange={(e) => setJavaPath(e.target.value)}
                placeholder="Use global Java runtime"
                className="w-full ui-btn-radius border border-white/10 bg-white/[0.04] px-3 py-1.5 font-mono text-xs text-white outline-none focus:border-[rgb(var(--accent-rgb))]"
              />
              <datalist id="profile-java-options">
                {javaRuntimes.map((rt) => (
                  <option key={rt.path} value={rt.path}>
                    {rt.label}
                  </option>
                ))}
              </datalist>
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Custom client.jar (optional)
              </span>
              <input
                type="text"
                value={customJarPath}
                onChange={(e) => setCustomJarPath(e.target.value)}
                placeholder="Auto-detect client.jar / launch.sh"
                className="w-full ui-btn-radius border border-white/10 bg-white/[0.04] px-3 py-1.5 font-mono text-xs text-white outline-none focus:border-[rgb(var(--accent-rgb))]"
              />
            </label>
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Dynamic Shader Backdrop
            </span>
            <div className="grid grid-cols-4 gap-2">
              {WALLPAPER_OPTIONS.map((w) => (
                <button
                  key={w.path}
                  type="button"
                  onClick={() => setWallpaper(w.path)}
                  className={`group relative h-14 overflow-hidden ui-chip-radius border-2 transition ${
                    wallpaper === w.path
                      ? 'border-[rgb(var(--accent-rgb))] shadow-[0_0_12px_rgb(var(--accent-rgb)/0.5)]'
                      : 'border-white/10 opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={w.path} alt={w.label} className="h-full w-full object-cover" />
                  <span className="absolute inset-x-0 bottom-0 bg-black/65 px-1 py-0.5 text-[9px] font-semibold text-white">
                    {w.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-white/10 bg-black/20 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="ui-btn-radius border border-white/10 px-4 py-1.5 text-xs font-semibold text-slate-300 hover:bg-white/[0.06]"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="accent-glow ui-btn-radius px-4 py-1.5 text-xs font-bold transition hover:brightness-110"
            style={{
              backgroundColor: 'rgb(var(--accent-rgb))',
              color: 'var(--accent-contrast)',
            }}
          >
            {editing ? 'Save Changes' : 'Create Instance'}
          </button>
        </div>
      </form>
    </div>
  );
};

interface AddAccountModalProps {
  open: boolean;
  onClose: () => void;
}

export const AddAccountModal: React.FC<AddAccountModalProps> = ({ open, onClose }) => {
  const { addOfflineAccount } = useLauncher();
  const [username, setUsername] = useState('');

  if (!open) return null;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) return;
    addOfflineAccount(username);
    setUsername('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
      <form onSubmit={submit} className="view-enter ui-panel-strong w-full max-w-sm shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <UserPlus className="h-4 w-4 text-accent" />
            <h3 className="text-sm font-bold text-white">Add Offline Account</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="space-y-3 p-5">
          <p className="text-xs text-slate-400">
            Create a local profile for LAN worlds, singleplayer testing, or offline modpack development.
          </p>
          <input
            type="text"
            autoFocus
            maxLength={16}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Username (3–16 chars)"
            className="w-full ui-btn-radius border border-white/10 bg-white/[0.04] px-3 py-2 font-mono text-sm text-white outline-none focus:border-[rgb(var(--accent-rgb))]"
          />
        </div>
        <div className="flex items-center justify-end gap-2 border-t border-white/10 bg-black/20 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="ui-btn-radius border border-white/10 px-3.5 py-1.5 text-xs font-semibold text-slate-300 hover:bg-white/[0.06]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={username.trim().length < 2}
            className="accent-glow ui-btn-radius px-4 py-1.5 text-xs font-bold transition disabled:opacity-40"
            style={{
              backgroundColor: 'rgb(var(--accent-rgb))',
              color: 'var(--accent-contrast)',
            }}
          >
            Add Account
          </button>
        </div>
      </form>
    </div>
  );
};

export const QuitDialog: React.FC = () => {
  const { quitDialogOpen, setQuitDialogOpen, setIsWindowMinimized, pushToast } = useLauncher();
  if (!quitDialogOpen) return null;

  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="view-enter ui-panel-strong w-full max-w-sm p-5 shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center ui-btn-radius bg-rose-500/15 text-rose-400">
            <Power className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Exit Pixileai Launcher?</h3>
            <p className="text-xs text-slate-400">
              Desktop prototype — minimize to dock or restart session.
            </p>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={() => setQuitDialogOpen(false)}
            className="ui-btn-radius border border-white/10 px-3.5 py-1.5 text-xs font-semibold text-slate-300 hover:bg-white/[0.07]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              setQuitDialogOpen(false);
              setIsWindowMinimized(true);
            }}
            className="ui-btn-radius border border-white/15 bg-white/[0.07] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-white/[0.12]"
          >
            Minimize to Tray
          </button>
          <button
            type="button"
            onClick={() => {
              setQuitDialogOpen(false);
              pushToast('Session refreshed', 'All launcher state saved locally', 'info');
            }}
            className="inline-flex items-center gap-1.5 ui-btn-radius bg-rose-500 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-rose-400"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Close
          </button>
        </div>
      </div>
    </div>
  );
};
