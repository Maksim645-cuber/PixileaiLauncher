import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Copy,
  Minus,
  Plus,
  Server,
  ShieldCheck,
  Square,
  Trash2,
  User,
  Wifi,
  X,
} from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';
import { AvatarHead } from './AvatarHead';

interface TitleBarProps {
  onOpenAddAccount: () => void;
}

export const TitleBar: React.FC<TitleBarProps> = ({ onOpenAddAccount }) => {
  const {
    isNative,
    systemInfo,
    accounts,
    activeAccount,
    switchAccount,
    removeAccount,
    servers,
    activeServer,
    setActiveServerId,
    isWindowMaximized,
    minimizeWindow,
    toggleMaximizeWindow,
    closeWindow,
    pushToast,
  } = useLauncher();

  const [accountOpen, setAccountOpen] = useState(false);
  const [serverOpen, setServerOpen] = useState(false);
  const accRef = useRef<HTMLDivElement | null>(null);
  const srvRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (accRef.current && !accRef.current.contains(e.target as Node)) setAccountOpen(false);
      if (srvRef.current && !srvRef.current.contains(e.target as Node)) setServerOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const copyIp = (ip: string, name: string) => {
    navigator.clipboard?.writeText(ip).catch(() => undefined);
    pushToast('Server IP copied', `${name} (${ip}) copied to clipboard`);
  };

  return (
    <header
      data-tauri-drag-region
      className="relative z-40 flex h-12 shrink-0 items-center justify-between border-b border-white/10 bg-[#080B10]/85 px-3 backdrop-blur-xl select-none"
    >
      {/* Brand mark */}
      <div data-tauri-drag-region className="flex items-center gap-2.5 pl-1">
        <div
          className="relative flex h-7 w-7 items-center justify-center ui-chip-radius border border-white/15 shadow-sm"
          style={{
            background:
              'linear-gradient(135deg, rgb(var(--accent-rgb)) 0%, rgb(var(--accent-rgb) / 0.55) 100%)',
            boxShadow: '0 0 14px rgb(var(--accent-rgb) / 0.45)',
          }}
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4 text-[#07110D]" fill="currentColor">
            <path d="M12 2L3 7v10l9 5 9-5V7l-9-5zm0 2.3L18.5 8 12 11.7 5.5 8 12 4.3zM5 9.8l6 3.4v6.3l-6-3.3V9.8zm8 9.7v-6.3l6-3.4v6.4l-6 3.3z" />
          </svg>
        </div>
        <div data-tauri-drag-region className="flex items-center gap-2">
          <span className="text-[13px] font-extrabold tracking-[0.14em] text-white">PIXILEAI</span>
          <span className="hidden font-mono text-[10px] font-medium text-slate-400 sm:inline">
            v2.4.0
          </span>
          {isNative && systemInfo && (
            <span className="hidden rounded border border-emerald-500/35 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase text-emerald-300 lg:inline">
              {systemInfo.osId} • {systemInfo.displayServer}
            </span>
          )}
        </div>
      </div>

      {/* Center Live Server Status Pill */}
      <div ref={srvRef} className="relative hidden md:block">
        <button
          type="button"
          onClick={() => {
            setServerOpen((o) => !o);
            setAccountOpen(false);
          }}
          className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-white/25 hover:bg-white/[0.08]"
        >
          <span className="relative flex h-2 w-2">
            <span
              className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-75"
              style={{ backgroundColor: activeServer.online ? '#10B981' : '#EF4444' }}
            />
            <span
              className="relative inline-flex h-2 w-2 rounded-full"
              style={{ backgroundColor: activeServer.online ? '#10B981' : '#EF4444' }}
            />
          </span>
          <span className="font-semibold text-white">{activeServer.name}:</span>
          <span className="text-emerald-400">Online</span>
          <span className="text-slate-500">—</span>
          <span className="font-mono text-[11px] text-slate-300">
            {activeServer.players.toLocaleString()} players
          </span>
          <ChevronDown className={`h-3.5 w-3.5 text-slate-400 transition ${serverOpen ? 'rotate-180' : ''}`} />
        </button>

        {serverOpen && (
          <div className="ui-panel-strong absolute left-1/2 top-11 z-50 w-80 -translate-x-1/2 p-2.5 shadow-2xl">
            <div className="mb-2 flex items-center justify-between px-2 pt-0.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <Server className="h-3.5 w-3.5 text-accent" />
                Favorite Servers
              </div>
              <span className="font-mono text-[10px] text-slate-500">LIVE PING</span>
            </div>
            <div className="space-y-1">
              {servers.map((srv) => {
                const isSelected = srv.id === activeServer.id;
                return (
                  <div
                    key={srv.id}
                    onClick={() => {
                      setActiveServerId(srv.id);
                      setServerOpen(false);
                    }}
                    className={`group flex cursor-pointer items-center justify-between ui-btn-radius border px-2.5 py-2 transition ${
                      isSelected
                        ? 'border-[rgb(var(--accent-rgb)/0.55)] bg-[rgb(var(--accent-rgb)/0.12)]'
                        : 'border-transparent hover:border-white/10 hover:bg-white/[0.05]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-semibold text-white">{srv.name}</span>
                        <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-medium text-slate-300">
                          {srv.tag}
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 font-mono text-[10px] text-slate-400">
                        <span className="truncate">{srv.ip}</span>
                        <span>•</span>
                        <span>{srv.players.toLocaleString()}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1 font-mono text-[10px] text-emerald-400">
                        <Wifi className="h-3 w-3" />
                        {srv.pingMs}ms
                      </div>
                      <button
                        type="button"
                        title="Copy IP"
                        onClick={(e) => {
                          e.stopPropagation();
                          copyIp(srv.ip, srv.name);
                        }}
                        className="rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white"
                      >
                        <Copy className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Right Account Switcher & Window Controls */}
      <div className="flex items-center gap-1.5">
        <div ref={accRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setAccountOpen((o) => !o);
              setServerOpen(false);
            }}
            className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] py-1 pl-1.5 pr-2.5 text-left transition hover:border-white/25 hover:bg-white/[0.08]"
          >
            <AvatarHead skinId={activeAccount.skinId} size={24} />
            <div className="hidden leading-tight sm:block">
              <div className="text-[11px] font-semibold text-white">{activeAccount.username}</div>
              <div className="flex items-center gap-1 text-[9px] text-slate-400">
                {activeAccount.type === 'Microsoft' ? (
                  <ShieldCheck className="h-2.5 w-2.5 text-emerald-400" />
                ) : (
                  <User className="h-2.5 w-2.5 text-amber-400" />
                )}
                {activeAccount.type}
              </div>
            </div>
            <ChevronDown
              className={`h-3.5 w-3.5 text-slate-400 transition ${accountOpen ? 'rotate-180' : ''}`}
            />
          </button>

          {accountOpen && (
            <div className="ui-panel-strong absolute right-0 top-11 z-50 w-64 p-2 shadow-2xl">
              <div className="mb-1.5 px-2 pt-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Accounts
              </div>
              <div className="space-y-1">
                {accounts.map((acc) => {
                  const isActive = acc.id === activeAccount.id;
                  return (
                    <div
                      key={acc.id}
                      onClick={() => {
                        switchAccount(acc.id);
                        setAccountOpen(false);
                      }}
                      className={`flex cursor-pointer items-center justify-between ui-btn-radius border px-2 py-1.5 transition ${
                        isActive
                          ? 'border-[rgb(var(--accent-rgb)/0.55)] bg-[rgb(var(--accent-rgb)/0.12)]'
                          : 'border-transparent hover:bg-white/[0.06]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <AvatarHead skinId={acc.skinId} size={28} />
                        <div>
                          <div className="text-xs font-semibold text-white">{acc.username}</div>
                          <div className="text-[10px] text-slate-400">{acc.type} account</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        {isActive && <Check className="h-3.5 w-3.5 text-accent" />}
                        {accounts.length > 1 && acc.type === 'Offline' && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              removeAccount(acc.id);
                            }}
                            className="rounded p-1 text-slate-500 hover:bg-rose-500/20 hover:text-rose-400"
                            title="Remove offline account"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="mt-2 border-t border-white/10 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setAccountOpen(false);
                    onOpenAddAccount();
                  }}
                  className="flex w-full items-center justify-center gap-1.5 ui-btn-radius border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-[rgb(var(--accent-rgb)/0.5)] hover:bg-[rgb(var(--accent-rgb)/0.12)] hover:text-white"
                >
                  <Plus className="h-3.5 w-3.5 text-accent" />
                  Add Offline Account
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Separator */}
        <div className="mx-1 h-4 w-px bg-white/10" />

        {/* Desktop Window Controls */}
        <div className="flex items-center">
          <button
            type="button"
            onClick={minimizeWindow}
            className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 transition hover:bg-white/10 hover:text-white"
            title="Minimize"
            aria-label="Minimize window"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={toggleMaximizeWindow}
            className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 transition hover:bg-white/10 hover:text-white"
            title={isWindowMaximized ? 'Restore window frame' : 'Maximize'}
            aria-label="Toggle maximize window"
          >
            <Square className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={closeWindow}
            className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 transition hover:bg-rose-500/90 hover:text-white"
            title="Close"
            aria-label="Close launcher"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </header>
  );
};
