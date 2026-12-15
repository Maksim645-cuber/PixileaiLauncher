import React from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useLauncher();

  if (toasts.length === 0) return null;

  return (
    <div className="pointer-events-none fixed bottom-16 right-5 z-[80] flex flex-col gap-2">
      {toasts.map((toast) => {
        const Icon =
          toast.tone === 'warn'
            ? AlertTriangle
            : toast.tone === 'info'
              ? Info
              : CheckCircle2;
        return (
          <div
            key={toast.id}
            className="view-enter pointer-events-auto flex w-72 items-start gap-2.5 ui-panel-strong px-3.5 py-2.5 shadow-2xl"
            style={{
              borderColor:
                toast.tone === 'warn'
                  ? 'rgba(245, 158, 11, 0.5)'
                  : toast.tone === 'info'
                    ? 'rgba(255, 255, 255, 0.16)'
                    : 'rgb(var(--accent-rgb) / 0.55)',
            }}
          >
            <Icon
              className={`mt-0.5 h-4 w-4 shrink-0 ${
                toast.tone === 'warn'
                  ? 'text-amber-400'
                  : toast.tone === 'info'
                    ? 'text-slate-300'
                    : 'text-accent'
              }`}
            />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-white">{toast.title}</div>
              {toast.description && (
                <div className="mt-0.5 text-[11px] text-slate-400">{toast.description}</div>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="rounded p-0.5 text-slate-500 hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
