import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export function AlertBanner({ type = 'error', message, onDismiss }) {
  if (!message) return null;

  const styles = {
    error: 'bg-rose-500/10 border-rose-500/30 text-rose-200',
    success: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200',
    info: 'bg-sky-500/10 border-sky-500/30 text-sky-200',
  };

  const Icon =
    type === 'success' ? CheckCircle2 : type === 'info' ? Info : AlertCircle;

  return (
    <div
      role="alert"
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${styles[type] || styles.error}`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="flex-1 leading-relaxed">{message}</div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-lg p-1 opacity-70 hover:bg-white/10 hover:opacity-100"
          aria-label="Dismiss message"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
