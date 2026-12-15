import React, { useEffect, useRef } from 'react';
import { Terminal, Trash2, X } from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';

export const LaunchConsole: React.FC = () => {
  const { consoleOpen, setConsoleOpen, logs, clearLogs, selectedProfile, launch } = useLauncher();
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (consoleOpen && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs, consoleOpen]);

  if (!consoleOpen) return null;

  return (
    <div className="relative z-30 flex h-44 shrink-0 flex-col border-t border-white/10 bg-[#06080D]/95 backdrop-blur-xl">
      <div className="flex h-8 shrink-0 items-center justify-between border-b border-white/10 px-3">
        <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-300">
          <Terminal className="h-3.5 w-3.5 text-accent" />
          <span>Instance Console — {selectedProfile.name}</span>
          <span
            className={`rounded-full px-2 py-0.5 font-mono text-[9px] uppercase ${
              launch.phase === 'running'
                ? 'bg-emerald-500/20 text-emerald-300'
                : launch.phase === 'idle'
                  ? 'bg-white/10 text-slate-400'
                  : 'bg-amber-500/20 text-amber-300'
            }`}
          >
            {launch.phase}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={clearLogs}
            className="flex items-center gap-1 rounded px-2 py-0.5 text-[10px] text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <Trash2 className="h-3 w-3" /> Clear
          </button>
          <button
            type="button"
            onClick={() => setConsoleOpen(false)}
            className="rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white"
            aria-label="Close console"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="launcher-scroll flex-1 overflow-y-auto px-3 py-2 font-mono text-[11px] leading-5"
      >
        {logs.length === 0 ? (
          <div className="text-slate-500">Console cleared. Hit PLAY to stream launch output.</div>
        ) : (
          logs.map((line) => (
            <div key={line.id} className="flex gap-2 whitespace-pre-wrap">
              <span className="shrink-0 text-slate-500">[{line.timestamp}]</span>
              <span
                className={`shrink-0 ${
                  line.level === 'OK'
                    ? 'text-emerald-400'
                    : line.level === 'WARN'
                      ? 'text-amber-400'
                      : 'text-sky-400'
                }`}
              >
                [{line.thread}/{line.level}]:
              </span>
              <span className="text-slate-200">{line.message}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
