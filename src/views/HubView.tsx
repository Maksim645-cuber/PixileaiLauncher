import React, { useMemo, useState } from 'react';
import {
  Box,
  Check,
  Compass,
  Cpu,
  Download,
  Eye,
  Flame,
  Globe,
  Layers,
  Leaf,
  Loader2,
  Map,
  Search,
  Shield,
  Sparkles,
  Sun,
  Trash2,
  Zap,
} from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';
import { searchModrinthProjects } from '../services/modrinth';
import type { AddonCategory, HubAddon } from '../types/launcher';

const ICON_MAP: Record<HubAddon['iconKey'], React.FC<{ className?: string }>> = {
  sparkles: Sparkles,
  zap: Zap,
  sun: Sun,
  layers: Layers,
  compass: Compass,
  cpu: Cpu,
  eye: Eye,
  box: Box,
  flame: Flame,
  shield: Shield,
  map: Map,
  leaf: Leaf,
};

const CATEGORIES: Array<{ id: 'all' | AddonCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'mod', label: 'Mods' },
  { id: 'shader', label: 'Shaders' },
  { id: 'resourcepack', label: 'Resource Packs' },
  { id: 'modpack', label: 'Modpacks' },
];

export const HubView: React.FC = () => {
  const { isNative, addons, installAddonRecord, selectedProfile, pushToast } = useLauncher();
  const [category, setCategory] = useState<'all' | AddonCategory>('all');
  const [sourceFilter, setSourceFilter] = useState<'All' | 'Modrinth' | 'CurseForge'>('All');
  const [onlyInstalled, setOnlyInstalled] = useState(false);
  const [query, setQuery] = useState('');
  const [installingIds, setInstallingIds] = useState<string[]>([]);

  // Live Modrinth API state (with graceful fallback to local curated catalog)
  const [liveResults, setLiveResults] = useState<HubAddon[] | null>(null);
  const [liveStatus, setLiveStatus] = useState<'catalog' | 'live-tauri' | 'live-web' | 'fallback'>('catalog');
  const [searchingLive, setSearchingLive] = useState(false);

  const installedSlugs = useMemo(
    () => new Set(addons.filter((a) => a.installed).map((a) => a.slug)),
    [addons],
  );

  const runLiveModrinthSearch = async () => {
    setSearchingLive(true);
    try {
      const res = await searchModrinthProjects({
        query: query.trim(),
        category,
        mcVersion: selectedProfile.mcVersion,
        limit: 20,
        installedSlugs,
      });
      setLiveResults(res.projects);
      setLiveStatus(res.source);
      pushToast(
        'Modrinth API synced',
        `Loaded ${res.projects.length} project(s) for MC ${selectedProfile.mcVersion}`,
      );
    } catch (err) {
      setLiveResults(null);
      setLiveStatus('fallback');
      pushToast(
        'Using curated catalog',
        isNative ? String(err) : 'Modrinth live API unreachable in browser sandbox; showing local catalog.',
        'info',
      );
    } finally {
      setSearchingLive(false);
    }
  };

  const baseList = useMemo(() => {
    if (liveResults && !onlyInstalled) {
      return liveResults.map((item) => {
        const match = addons.find((a) => a.slug === item.slug);
        return match ? { ...item, installed: match.installed, enabled: match.enabled, id: match.id } : item;
      });
    }
    return addons;
  }, [liveResults, onlyInstalled, addons]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return baseList.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (sourceFilter !== 'All' && item.source !== sourceFilter) return false;
      if (onlyInstalled && !item.installed) return false;
      if (liveResults && !onlyInstalled) return true;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.author.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [baseList, category, sourceFilter, onlyInstalled, query, liveResults]);

  const handleInstallClick = async (addon: HubAddon) => {
    if (installingIds.includes(addon.id)) return;
    setInstallingIds((prev) => [...prev, addon.id]);
    try {
      await installAddonRecord(addon);
    } finally {
      setInstallingIds((prev) => prev.filter((id) => id !== addon.id));
    }
  };

  return (
    <div className="view-enter relative z-10 h-full overflow-y-auto launcher-scroll px-6 py-6 lg:px-9">
      <div className="mx-auto max-w-6xl space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="ui-title-glow text-2xl font-extrabold tracking-tight text-white">
              Mods &amp; Shaders Hub
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Modrinth v2 API &amp; CurseForge browser targeting{' '}
              <span className="font-semibold text-white">{selectedProfile.name}</span> ({selectedProfile.mcVersion}).
              {isNative && (
                <span className="ml-1 text-emerald-400">Downloads write directly to your instance folder.</span>
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 ui-chip-radius border px-2.5 py-1 font-mono text-[10px] font-semibold ${
                liveStatus === 'live-tauri' || liveStatus === 'live-web'
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-white/15 bg-white/[0.04] text-slate-300'
              }`}
            >
              <Globe className="h-3 w-3" />
              {liveStatus === 'live-tauri'
                ? 'Modrinth Live (Rust)'
                : liveStatus === 'live-web'
                  ? 'Modrinth Live (Web)'
                  : liveStatus === 'fallback'
                    ? 'Fallback Catalog'
                    : 'Local Catalog'}
            </span>
            <span className="ui-chip-radius border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1 font-mono text-[11px] font-semibold text-emerald-300">
              {addons.filter((a) => a.installed).length} Installed
            </span>
          </div>
        </div>

        {/* Category Tabs & Filters */}
        <div className="ui-panel flex flex-col gap-3 p-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setCategory(cat.id);
                  if (liveResults) setLiveResults(null);
                }}
                className={`ui-chip-radius px-3 py-1.5 text-xs font-semibold transition ${
                  category === cat.id
                    ? 'bg-accent text-[var(--accent-contrast)] shadow-sm'
                    : 'text-slate-300 hover:bg-white/[0.08] hover:text-white'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void runLiveModrinthSearch();
              }}
              className="relative flex min-w-[220px] flex-1 items-center gap-1.5 lg:w-72"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search mods, shaders..."
                  className="w-full ui-chip-radius border border-white/10 bg-black/30 py-1.5 pl-8 pr-2.5 text-xs text-white placeholder-slate-500 outline-none focus:border-[rgb(var(--accent-rgb))]"
                />
              </div>
              <button
                type="submit"
                disabled={searchingLive}
                title="Query live Modrinth v2 API"
                className="inline-flex shrink-0 items-center gap-1 ui-chip-radius border border-[rgb(var(--accent-rgb)/0.6)] bg-[rgb(var(--accent-rgb)/0.16)] px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-[rgb(var(--accent-rgb)/0.28)] disabled:opacity-50"
              >
                {searchingLive ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Globe className="h-3.5 w-3.5 text-accent" />}
                <span className="hidden sm:inline">Live</span>
              </button>
            </form>

            {liveResults && (
              <button
                type="button"
                onClick={() => {
                  setLiveResults(null);
                  setLiveStatus('catalog');
                }}
                className="ui-chip-radius border border-white/10 bg-white/[0.04] px-2 py-1.5 text-[11px] text-slate-300 hover:text-white"
              >
                Local
              </button>
            )}

            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value as 'All' | 'Modrinth' | 'CurseForge')}
              className="ui-chip-radius border border-white/10 bg-[#0D1119] px-2.5 py-1.5 text-xs font-medium text-slate-200 outline-none focus:border-[rgb(var(--accent-rgb))]"
            >
              <option value="All">All Sources</option>
              <option value="Modrinth">Modrinth</option>
              <option value="CurseForge">CurseForge</option>
            </select>

            <button
              type="button"
              onClick={() => setOnlyInstalled((v) => !v)}
              className={`ui-chip-radius border px-2.5 py-1.5 text-xs font-semibold transition ${
                onlyInstalled
                  ? 'border-[rgb(var(--accent-rgb))] bg-[rgb(var(--accent-rgb)/0.16)] text-white'
                  : 'border-white/10 bg-white/[0.03] text-slate-400 hover:text-white'
              }`}
            >
              Installed
            </button>
          </div>
        </div>

        {/* Cards List */}
        {filtered.length === 0 ? (
          <div className="ui-panel p-12 text-center text-sm text-slate-400">
            No matching addons found. Try searching the live Modrinth API or clearing your filters.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {filtered.map((addon) => {
              const Icon = ICON_MAP[addon.iconKey];
              const isInstalling = installingIds.includes(addon.id);
              const impactColor =
                addon.fpsImpact === 'Boost'
                  ? 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30'
                  : addon.fpsImpact === 'Low'
                    ? 'text-sky-300 bg-sky-500/15 border-sky-500/30'
                    : addon.fpsImpact === 'Medium'
                      ? 'text-amber-300 bg-amber-500/15 border-amber-500/30'
                      : 'text-rose-300 bg-rose-500/15 border-rose-500/30';

              return (
                <div key={addon.id} className="ui-card flex flex-col justify-between gap-3 p-4">
                  <div className="flex items-start gap-3.5">
                    {addon.iconUrl ? (
                      <img
                        src={addon.iconUrl}
                        alt={addon.name}
                        className="h-12 w-12 shrink-0 ui-chip-radius border border-white/15 bg-black/40 object-cover"
                      />
                    ) : (
                      <div
                        className="flex h-12 w-12 shrink-0 items-center justify-center ui-chip-radius border border-white/15"
                        style={{
                          background: `linear-gradient(135deg, ${addon.accentColor}38, ${addon.accentColor}12)`,
                          color: addon.accentColor,
                        }}
                      >
                        <Icon className="h-6 w-6" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate text-sm font-bold text-white">{addon.name}</h3>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                            addon.source === 'Modrinth'
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : 'bg-orange-500/15 text-orange-300'
                          }`}
                        >
                          {addon.source}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        by <span className="text-slate-200">{addon.author}</span> •{' '}
                        <span className="capitalize">{addon.category}</span>
                      </div>
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-300/90">
                        {addon.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Download className="h-3 w-3" /> {addon.downloads}
                      </span>
                      <span>•</span>
                      <span className="max-w-[110px] truncate">{addon.version}</span>
                      <span className={`rounded border px-1.5 py-0.5 font-sans font-semibold ${impactColor}`}>
                        {addon.fpsImpact === 'Boost' ? 'FPS Boost' : `${addon.fpsImpact} Impact`}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleInstallClick(addon)}
                      disabled={isInstalling}
                      className={`group inline-flex min-w-[106px] items-center justify-center gap-1.5 ui-chip-radius px-3 py-1.5 text-xs font-bold transition ${
                        addon.installed
                          ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:border-rose-500/50 hover:bg-rose-500/20 hover:text-rose-200'
                          : 'hover:brightness-110'
                      }`}
                      style={
                        !addon.installed
                          ? {
                              backgroundColor: 'rgb(var(--accent-rgb))',
                              color: 'var(--accent-contrast)',
                            }
                          : undefined
                      }
                    >
                      {isInstalling ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Downloading
                        </>
                      ) : addon.installed ? (
                        <>
                          <Check className="h-3.5 w-3.5 group-hover:hidden" />
                          <Trash2 className="hidden h-3.5 w-3.5 group-hover:block" />
                          <span className="group-hover:hidden">Installed</span>
                          <span className="hidden group-hover:inline">Remove</span>
                        </>
                      ) : (
                        <>
                          <Download className="h-3.5 w-3.5" /> Install
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
