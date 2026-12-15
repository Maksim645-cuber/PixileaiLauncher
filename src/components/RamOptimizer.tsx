import React, { useMemo } from 'react';
import { Copy, Cpu, Sparkles, Zap } from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';
import { buildJvmFlags, getRamZone } from '../data/defaults';

interface RamOptimizerProps {
  compact?: boolean;
}

export const RamOptimizer: React.FC<RamOptimizerProps> = ({ compact = false }) => {
  const { settings, updateSettings, effectiveEstimatedFps, pushToast } = useLauncher();

  const zone = getRamZone(settings.ramGb);
  const jvmFlags = useMemo(
    () => buildJvmFlags(settings.ramGb, settings.aikarFlags, settings.customJvmArgs),
    [settings.ramGb, settings.aikarFlags, settings.customJvmArgs],
  );

  const osReserved = 2.5;
  const freeHeadroom = Math.max(0, Number((settings.systemRamGb - settings.ramGb - osReserved).toFixed(1)));
  const allocatedPct = (settings.ramGb / settings.systemRamGb) * 100;
  const osPct = (osReserved / settings.systemRamGb) * 100;

  const copyFlags = () => {
    navigator.clipboard?.writeText(jvmFlags).catch(() => undefined);
    pushToast('JVM Flags copied', 'Copied active launch arguments to clipboard');
  };

  return (
    <div className="space-y-4">
      {/* Header row with live GB readout & Zone badge */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center ui-chip-radius bg-white/[0.06] border border-white/10">
            <Cpu className="h-4 w-4 text-accent" />
          </div>
          <div>
            <div className="text-sm font-bold text-white">RAM Allocation & JVM Optimizer</div>
            <div className="text-xs text-slate-400">
              System memory detected: <span className="font-mono text-slate-200">{settings.systemRamGb} GB</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span
            className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold"
            style={{
              borderColor: `${zone.color}55`,
              backgroundColor: `${zone.color}1C`,
              color: zone.color,
            }}
          >
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: zone.color }} />
            {zone.label}
          </span>
          <div className="font-mono text-2xl font-bold tracking-tight text-white">
            {settings.ramGb}
            <span className="ml-0.5 text-sm font-medium text-slate-400">GB</span>
          </div>
        </div>
      </div>

      {/* Visual Color-Coded Slider */}
      <div className="space-y-2">
        <div className="relative flex h-5 items-center">
          <div
            className="pointer-events-none absolute left-0 right-0 top-1/2 h-2 -translate-y-1/2 rounded-full opacity-95"
            style={{
              background:
                'linear-gradient(90deg, #38BDF8 0%, #38BDF8 14%, #10B981 18%, #10B981 46%, #F59E0B 52%, #F59E0B 72%, #EF4444 78%, #EF4444 100%)',
            }}
          />
          <input
            type="range"
            min={2}
            max={16}
            step={1}
            value={settings.ramGb}
            onChange={(e) => updateSettings({ ramGb: Number(e.target.value) })}
            aria-label="Allocated RAM in gigabytes"
            className="launcher-slider relative z-10 w-full"
          />
        </div>
        <div className="flex justify-between font-mono text-[10px] text-slate-400">
          <span>2GB</span>
          <span className="text-emerald-400">4–8GB Optimal</span>
          <span className="text-amber-400">9–12GB Heavy</span>
          <span className="text-rose-400">13–16GB Over</span>
        </div>
      </div>

      {/* Live Memory Distribution Bar */}
      <div className="space-y-1.5">
        <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-white/[0.06] border border-white/10">
          <div
            className="h-full bg-slate-500/80 transition-all duration-300"
            style={{ width: `${osPct}%` }}
            title={`OS Reserved: ${osReserved}GB`}
          />
          <div
            className="h-full transition-all duration-300"
            style={{
              width: `${allocatedPct}%`,
              backgroundColor: zone.color,
              boxShadow: `0 0 12px ${zone.color}`,
            }}
            title={`Minecraft Heap: ${settings.ramGb}GB`}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-slate-500" /> OS ~{osReserved}GB
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: zone.color }} /> Heap {settings.ramGb}GB
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-white/15" /> Free {freeHeadroom}GB
            </span>
          </div>
          <span className="text-slate-300">{zone.summary}</span>
        </div>
      </div>

      {/* Auto-Optimize FPS (Aikar's Flags) Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 ui-btn-radius border border-white/10 bg-white/[0.03] px-3.5 py-3">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-9 w-9 items-center justify-center ui-chip-radius transition ${
              settings.aikarFlags
                ? 'bg-[rgb(var(--accent-rgb)/0.2)] text-accent shadow-[0_0_14px_rgb(var(--accent-rgb)/0.25)]'
                : 'bg-white/[0.05] text-slate-400'
            }`}
          >
            <Zap className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-white">
              Auto-Optimize FPS (Aikar&apos;s Flags)
              {settings.aikarFlags && (
                <span className="inline-flex items-center gap-1 rounded bg-[rgb(var(--accent-rgb)/0.2)] px-1.5 py-0.5 font-mono text-[9px] font-semibold text-accent">
                  <Sparkles className="h-2.5 w-2.5" /> +9% 1% LOWS
                </span>
              )}
            </div>
            <div className="text-[11px] text-slate-400">
              Tuned G1GC garbage collector flags to cut frame drops • Est.{' '}
              <span className="font-mono text-white">{effectiveEstimatedFps} FPS</span>
            </div>
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={settings.aikarFlags}
          onClick={() => updateSettings({ aikarFlags: !settings.aikarFlags })}
          className={`relative h-6 w-11 rounded-full transition-colors ${
            settings.aikarFlags ? 'bg-accent' : 'bg-white/15'
          }`}
        >
          <span
            className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
              settings.aikarFlags ? 'translate-x-5' : 'translate-x-0.5'
            }`}
          />
        </button>
      </div>

      {/* Live JVM Args Preview (non-compact) */}
      {!compact && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Generated JVM Arguments
            </span>
            <button
              type="button"
              onClick={copyFlags}
              className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              <Copy className="h-3 w-3" /> Copy
            </button>
          </div>
          <div className="launcher-scroll max-h-20 overflow-y-auto ui-btn-radius border border-white/10 bg-[#06080D]/80 p-2.5 font-mono text-[11px] leading-relaxed text-emerald-300/90">
            {jvmFlags}
          </div>
        </div>
      )}
    </div>
  );
};
