import { useEffect, useState } from 'react';
import { Lock, Delete } from 'lucide-react';

interface PinLockOverlayProps {
  expectedPin: string;
  onUnlock: () => void;
}

export function PinLockOverlay({ expectedPin, onUnlock }: PinLockOverlayProps) {
  const [entered, setEntered] = useState('');
  const [error, setError] = useState(false);

  const submitDigit = (digit: string) => {
    setError(false);
    setEntered((prev) => {
      if (prev.length >= 4) return prev;
      const next = prev + digit;
      if (next.length === 4) {
        if (next === expectedPin) {
          setTimeout(() => onUnlock(), 80);
        } else {
          setError(true);
          setTimeout(() => setEntered(''), 350);
        }
      }
      return next;
    });
  };

  const handleBackspace = () => {
    setError(false);
    setEntered((prev) => prev.slice(0, -1));
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) {
        submitDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="KCG Owner Hub Privacy PIN Lock"
      className="fixed inset-0 z-50 flex items-center justify-center bg-canvas p-6"
    >
      <div className="w-full max-w-xs rounded-2xl border border-hairline bg-surface p-6 sm:p-7 text-center shadow-2xl">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/15 border border-accent/40 text-accent-hi">
          <Lock className="h-5 w-5" />
        </div>

        <h1 className="mt-4 font-display text-xl font-bold text-ink">
          KCG Owner Hub
        </h1>
        <p className="mt-1 text-xs text-muted">
          Field Privacy Lock · Enter 4-digit PIN
        </p>

        {/* PIN Dots */}
        <div className="mt-6 flex items-center justify-center gap-3.5" aria-live="polite">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className={`h-3.5 w-3.5 rounded-full border transition-colors ${
                error
                  ? 'border-status-rose bg-status-rose'
                  : idx < entered.length
                    ? 'border-accent-hi bg-accent'
                    : 'border-hairline bg-canvas'
              }`}
            />
          ))}
        </div>

        <div className="h-5 mt-2">
          {error && (
            <p role="alert" className="text-xs font-medium text-status-rose">
              Incorrect PIN — try again
            </p>
          )}
        </div>

        {/* Keypad */}
        <div className="mt-3 grid grid-cols-3 gap-2.5">
          {keys.map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => submitDigit(digit)}
              className="h-14 rounded-xl border border-hairline bg-canvas font-display text-lg font-bold text-ink hover:border-accent/60 hover:bg-surface-hover active:scale-95 transition-all tabular-nums"
            >
              {digit}
            </button>
          ))}
          <div />
          <button
            type="button"
            onClick={() => submitDigit('0')}
            className="h-14 rounded-xl border border-hairline bg-canvas font-display text-lg font-bold text-ink hover:border-accent/60 hover:bg-surface-hover active:scale-95 transition-all tabular-nums"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Delete last digit"
            className="h-14 rounded-xl border border-hairline bg-canvas flex items-center justify-center text-muted hover:border-accent/60 hover:text-ink active:scale-95 transition-all"
          >
            <Delete className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-5 text-[11px] text-muted">
          Default PIN is <span className="font-mono text-accent-hi">2026</span> (editable in Settings)
        </p>
      </div>
    </div>
  );
}
