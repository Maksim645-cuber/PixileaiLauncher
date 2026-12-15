import React, { useState } from 'react';
import {
  Compass,
  Gamepad2,
  Layers,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Shirt,
  Terminal,
} from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';
import type { NavTab } from '../types/launcher';

interface NavItem {
  id: NavTab;
  label: string;
  shortLabel: string;
  icon: React.FC<{ className?: string }>;
  badge?: string;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'play', label: 'Play Hub', shortLabel: 'Play', icon: Gamepad2 },
  { id: 'profiles', label: 'Modpacks & Instances', shortLabel: 'Instances', icon: Layers },
  { id: 'skins', label: 'Skin & Cape Studio', shortLabel: 'Skins', icon: Shirt },
  { id: 'hub', label: 'Mods & Shaders Hub', shortLabel: 'Hub', icon: Compass },
  { id: 'theme', label: 'Appearance & Theme', shortLabel: 'Theme', icon: Palette },
  { id: 'settings', label: 'Settings', shortLabel: 'Settings', icon: Settings },
];

export const Sidebar: React.FC = () => {
  const { activeTab, setActiveTab, launch, consoleOpen, setConsoleOpen, profiles, addons } =
    useLauncher();
  const [expanded, setExpanded] = useState(false);

  const installedCount = addons.filter((a) => a.installed).length;

  return (
    <aside
      className={`relative z-30 flex shrink-0 flex-col justify-between border-r border-white/10 bg-[#080B10]/[0.72] backdrop-blur-xl transition-all duration-200 ${
        expanded ? 'w-52' : 'w-[76px]'
      }`}
    >
      {/* Top nav items */}
      <nav className="flex flex-col gap-1.5 px-2.5 pt-3">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          const count =
            item.id === 'profiles'
              ? profiles.length
              : item.id === 'hub'
                ? installedCount
                : undefined;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              title={!expanded ? item.label : undefined}
              className={`group relative flex items-center ui-btn-radius transition-all duration-150 ${
                expanded
                  ? 'h-11 justify-start gap-3 px-3'
                  : 'h-14 flex-col justify-center gap-1 px-1'
              } ${
                isActive
                  ? 'bg-[rgb(var(--accent-rgb)/0.16)] text-white'
                  : 'text-slate-400 hover:bg-white/[0.06] hover:text-slate-100'
              }`}
              style={
                isActive
                  ? {
                      boxShadow: 'inset 0 0 0 1px rgb(var(--accent-rgb) / 0.35)',
                    }
                  : undefined
              }
            >
              {/* Glowing active indicator pill */}
              {isActive && (
                <span
                  className="absolute -left-2.5 top-1/2 h-7 w-1 -translate-y-1/2 rounded-r-full"
                  style={{
                    backgroundColor: 'rgb(var(--accent-rgb))',
                    boxShadow: '0 0 14px rgb(var(--accent-rgb) / 0.9)',
                  }}
                />
              )}

              <div className="relative">
                <Icon
                  className={`h-[19px] w-[19px] transition-colors ${
                    isActive ? 'text-accent' : 'text-slate-400 group-hover:text-white'
                  }`}
                />
                {!expanded && item.id === 'play' && launch.phase === 'running' && (
                  <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#10B981]" />
                )}
              </div>

              {expanded ? (
                <div className="flex flex-1 items-center justify-between overflow-hidden">
                  <span className="truncate text-[13px] font-semibold">{item.label}</span>
                  {count !== undefined && (
                    <span className="ml-2 rounded-full bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                      {count}
                    </span>
                  )}
                </div>
              ) : (
                <span
                  className={`text-[10px] font-semibold tracking-wide ${
                    isActive ? 'text-white' : 'text-slate-500 group-hover:text-slate-300'
                  }`}
                >
                  {item.shortLabel}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom utilities: Live Console toggle & Expand rail */}
      <div className="flex flex-col gap-1.5 border-t border-white/10 p-2.5">
        <button
          type="button"
          onClick={() => setConsoleOpen(!consoleOpen)}
          title="Toggle launch console"
          className={`flex items-center ui-btn-radius transition ${
            expanded ? 'h-9 gap-2.5 px-3' : 'h-10 flex-col justify-center gap-0.5'
          } ${
            consoleOpen
              ? 'bg-[rgb(var(--accent-rgb)/0.18)] text-accent'
              : 'text-slate-400 hover:bg-white/[0.06] hover:text-white'
          }`}
        >
          <Terminal className="h-4 w-4" />
          {expanded ? (
            <span className="text-xs font-medium">Console Logs</span>
          ) : (
            <span className="text-[9px] font-medium">Logs</span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          title={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
          className={`flex items-center ui-btn-radius text-slate-500 transition hover:bg-white/[0.06] hover:text-slate-200 ${
            expanded ? 'h-9 gap-2.5 px-3' : 'h-9 justify-center'
          }`}
        >
          {expanded ? (
            <>
              <PanelLeftClose className="h-4 w-4" />
              <span className="text-xs font-medium">Compact</span>
            </>
          ) : (
            <PanelLeftOpen className="h-4 w-4" />
          )}
        </button>
      </div>
    </aside>
  );
};
