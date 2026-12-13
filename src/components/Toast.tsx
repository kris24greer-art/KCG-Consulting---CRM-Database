import { CheckCircle2, AlertTriangle, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  text: string;
  tone?: 'success' | 'warning';
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) return null;

  const isWarning = toast.tone === 'warning';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 right-4 lg:bottom-6 lg:right-6 z-50 max-w-sm"
    >
      <div
        className={`flex items-center gap-3 rounded-xl border px-4 py-3 shadow-xl backdrop-blur-md ${
          isWarning
            ? 'border-status-amber/40 bg-surface/95 text-ink'
            : 'border-accent/50 bg-surface/95 text-ink'
        }`}
      >
        {isWarning ? (
          <AlertTriangle className="h-4 w-4 shrink-0 text-status-amber" />
        ) : (
          <CheckCircle2 className="h-4 w-4 shrink-0 text-status-emerald" />
        )}
        <p className="text-sm font-medium leading-snug">{toast.text}</p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="ml-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-surface-hover hover:text-ink transition-colors"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
