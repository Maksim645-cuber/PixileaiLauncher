import React, { useMemo, useState } from 'react';
import {
  Clock,
  Copy,
  Cpu,
  Edit3,
  FolderOpen,
  Play,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';
import type { ModLoader, Profile } from '../types/launcher';

interface ProfilesViewProps {
  onCreate: () => void;
  onEdit: (profile: Profile) => void;
}

const LOADER_FILTERS: Array<'All' | ModLoader> = ['All', 'Vanilla', 'Fabric', 'Forge', 'Custom'];

export const ProfilesView: React.FC<ProfilesViewProps> = ({ onCreate, onEdit }) => {
  const {
    profiles,
    selectedProfileId,
    selectProfile,
    duplicateProfile,
    deleteProfile,
    startLaunch,
    setActiveTab,
    openInstanceDir,
  } = useLauncher();

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'All' | ModLoader>('All');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return profiles.filter((p) => {
      if (filter !== 'All' && p.loader !== filter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.mcVersion.includes(q) ||
        p.loader.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q)
      );
    });
  }, [profiles, query, filter]);

  return (
    <div className="view-enter relative z-10 h-full overflow-y-auto launcher-scroll px-6 py-6 lg:px-9">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="ui-title-glow text-2xl font-extrabold tracking-tight text-white">
              Modpacks &amp; Instances
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Manage isolated Minecraft profiles, mod loaders, RAM overrides, and shader backdrops.
            </p>
          </div>
          <button
            type="button"
            onClick={onCreate}
            className="accent-glow inline-flex items-center gap-2 ui-btn-radius px-4 py-2 text-xs font-bold transition hover:brightness-110"
            style={{
              backgroundColor: 'rgb(var(--accent-rgb))',
              color: 'var(--accent-contrast)',
            }}
          >
            <Plus className="h-4 w-4" /> New Instance
          </button>
        </div>

        {/* Search & Filter Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search profiles or versions..."
              className="w-full ui-btn-radius border border-white/10 bg-white/[0.04] py-2 pl-9 pr-3 text-xs text-white placeholder-slate-500 outline-none focus:border-[rgb(var(--accent-rgb))]"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {LOADER_FILTERS.map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setFilter(l)}
                className={`ui-chip-radius border px-3 py-1.5 text-xs font-semibold transition ${
                  filter === l
                    ? 'border-[rgb(var(--accent-rgb)/0.65)] bg-[rgb(var(--accent-rgb)/0.16)] text-white'
                    : 'border-white/10 bg-white/[0.03] text-slate-400 hover:bg-white/[0.07] hover:text-white'
                }`}
              >
                {l}
              </button>
            ))}
          </div>
        </div>

        {/* Instances Grid */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((profile) => {
            const isSelected = profile.id === selectedProfileId;
            return (
              <div
                key={profile.id}
                className={`group ui-card flex flex-col overflow-hidden ${
                  isSelected ? 'accent-ring' : ''
                }`}
              >
                <div className="relative h-32 overflow-hidden bg-slate-900">
                  <img
                    src={profile.wallpaper}
                    alt={profile.name}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B0E14] via-black/35 to-transparent" />
                  <div className="absolute left-3 top-3 flex items-center gap-1.5">
                    <span className="rounded border border-white/15 bg-black/55 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-md">
                      {profile.loader}
                    </span>
                    <span className="rounded bg-black/55 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-200 backdrop-blur-md">
                      {profile.mcVersion}
                    </span>
                  </div>
                  {isSelected && (
                    <span
                      className="absolute right-3 top-3 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider"
                      style={{
                        backgroundColor: 'rgb(var(--accent-rgb))',
                        color: 'var(--accent-contrast)',
                      }}
                    >
                      Active
                    </span>
                  )}
                  <div className="absolute bottom-2.5 left-3 right-3">
                    <h3 className="truncate text-base font-bold text-white">{profile.name}</h3>
                    <p className="truncate text-[11px] text-slate-300">{profile.subtitle}</p>
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="ui-chip-radius bg-white/[0.04] px-2 py-1.5">
                      <div className="flex items-center justify-center gap-1 text-[9px] uppercase text-slate-400">
                        <Clock className="h-2.5 w-2.5" /> Hours
                      </div>
                      <div className="mt-0.5 font-mono text-xs font-bold text-white">
                        {profile.hoursPlayed.toFixed(1)}h
                      </div>
                    </div>
                    <div className="ui-chip-radius bg-white/[0.04] px-2 py-1.5">
                      <div className="flex items-center justify-center gap-1 text-[9px] uppercase text-slate-400">
                        <Cpu className="h-2.5 w-2.5" /> RAM
                      </div>
                      <div className="mt-0.5 font-mono text-xs font-bold text-white">
                        {profile.ramGb} GB
                      </div>
                    </div>
                    <div className="ui-chip-radius bg-white/[0.04] px-2 py-1.5">
                      <div className="text-[9px] uppercase text-slate-400">Mods</div>
                      <div className="mt-0.5 font-mono text-xs font-bold text-white">
                        {profile.modCount}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
                    <span>Last played: {profile.lastPlayed}</span>
                    <span className="font-mono text-emerald-400">~{profile.estimatedFps} FPS</span>
                  </div>

                  <div className="mt-4 flex items-center gap-2 border-t border-white/10 pt-3">
                    <button
                      type="button"
                      onClick={() => {
                        selectProfile(profile.id);
                        setActiveTab('play');
                        startLaunch(profile.id);
                      }}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 ui-btn-radius py-2 text-xs font-bold transition hover:brightness-110"
                      style={{
                        backgroundColor: 'rgb(var(--accent-rgb))',
                        color: 'var(--accent-contrast)',
                      }}
                    >
                      <Play className="h-3.5 w-3.5 fill-current" /> Launch
                    </button>
                    <button
                      type="button"
                      onClick={() => onEdit(profile)}
                      title="Quick edit"
                      className="ui-btn-radius border border-white/10 bg-white/[0.04] p-2 text-slate-300 hover:bg-white/10 hover:text-white"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => duplicateProfile(profile.id)}
                      title="Duplicate"
                      className="ui-btn-radius border border-white/10 bg-white/[0.04] p-2 text-slate-300 hover:bg-white/10 hover:text-white"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void openInstanceDir(profile.id)}
                      title="Open instance folder (xdg-open)"
                      className="ui-btn-radius border border-white/10 bg-white/[0.04] p-2 text-slate-300 hover:bg-white/10 hover:text-white"
                    >
                      <FolderOpen className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteProfile(profile.id)}
                      title="Delete instance"
                      className="ui-btn-radius border border-white/10 bg-white/[0.04] p-2 text-slate-400 hover:border-rose-500/40 hover:bg-rose-500/15 hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}

          {/* Create Instance Card */}
          <button
            type="button"
            onClick={onCreate}
            className="flex min-h-[260px] flex-col items-center justify-center gap-3 ui-card border-dashed border-white/20 bg-white/[0.02] p-6 text-slate-400 transition hover:border-[rgb(var(--accent-rgb)/0.7)] hover:bg-[rgb(var(--accent-rgb)/0.06)] hover:text-white"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-white/[0.05]">
              <Plus className="h-6 w-6 text-accent" />
            </div>
            <div className="text-center">
              <div className="text-sm font-bold text-white">Create New Instance</div>
              <div className="mt-1 text-xs text-slate-400">
                Vanilla, Fabric, Forge, or custom modpack
              </div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};
