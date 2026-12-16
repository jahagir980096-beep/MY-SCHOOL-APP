import React, { useEffect, useRef } from 'react';
import { AlertTriangle } from 'lucide-react';

interface CancelConfirmDialogProps {
  open: boolean;
  onConfirmYes: () => void;
  onCancelNo: () => void;
}

export const CancelConfirmDialog: React.FC<CancelConfirmDialogProps> = ({
  open,
  onConfirmYes,
  onCancelNo,
}) => {
  const noButtonRef = useRef<HTMLButtonElement>(null);
  const yesButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      yesButtonRef.current?.focus();
    }, 10);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (!open) return;
      if (e.key === 'Escape' || e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        e.stopPropagation();
        onCancelNo();
      } else if (e.key === 'Enter' || e.key === 'y' || e.key === 'Y') {
        e.preventDefault();
        e.stopPropagation();
        onConfirmYes();
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'Tab') {
        e.preventDefault();
        if (document.activeElement === yesButtonRef.current) {
          noButtonRef.current?.focus();
        } else {
          yesButtonRef.current?.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [open, onConfirmYes, onCancelNo]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cancel-confirm-title"
    >
      <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h3
              id="cancel-confirm-title"
              className="font-display text-base font-semibold text-slate-900 dark:text-slate-100"
            >
              Do you want to cancel?
            </h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Unsaved changes will be discarded if you leave now.
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            ref={noButtonRef}
            type="button"
            onClick={onCancelNo}
            className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 dark:focus-visible:ring-offset-slate-900"
          >
            No (Esc)
          </button>
          <button
            ref={yesButtonRef}
            type="button"
            onClick={onConfirmYes}
            className="min-h-[40px] rounded-lg bg-blue-700 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:bg-blue-600 dark:hover:bg-blue-500 dark:focus-visible:ring-offset-slate-900"
          >
            Yes (Enter)
          </button>
        </div>
      </div>
    </div>
  );
};
