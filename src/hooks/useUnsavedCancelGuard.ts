import { useCallback, useEffect, useRef, useState } from 'react';

interface UseUnsavedCancelGuardOptions {
  isDirty: boolean;
  onDiscard: () => void;
  active?: boolean;
}

/**
 * Reusable guard for any modal, drawer, or entry form:
 * - If isDirty is false (empty/unchanged): exits immediately without popup.
 * - If isDirty is true: opens "Do you want to cancel?" dialog.
 * - If user chooses No: closes dialog and restores focus to the exact field & cursor.
 * - Intercepts Escape key automatically when active.
 */
export function useUnsavedCancelGuard({
  isDirty,
  onDiscard,
  active = true,
}: UseUnsavedCancelGuardOptions) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const lastFocusedElRef = useRef<HTMLElement | null>(null);
  const lastSelectionRef = useRef<{ start: number | null; end: number | null }>({
    start: null,
    end: null,
  });

  const requestCancel = useCallback(() => {
    if (!isDirty) {
      onDiscard();
      return;
    }
    const activeEl = document.activeElement as HTMLElement | null;
    lastFocusedElRef.current = activeEl;
    if (
      activeEl &&
      (activeEl instanceof HTMLInputElement || activeEl instanceof HTMLTextAreaElement)
    ) {
      lastSelectionRef.current = {
        start: activeEl.selectionStart,
        end: activeEl.selectionEnd,
      };
    }
    setConfirmOpen(true);
  }, [isDirty, onDiscard]);

  const confirmYes = useCallback(() => {
    setConfirmOpen(false);
    onDiscard();
  }, [onDiscard]);

  const cancelNo = useCallback(() => {
    setConfirmOpen(false);
    window.setTimeout(() => {
      const el = lastFocusedElRef.current;
      if (el && document.contains(el)) {
        el.focus();
        if (
          (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) &&
          lastSelectionRef.current.start !== null
        ) {
          try {
            el.setSelectionRange(
              lastSelectionRef.current.start,
              lastSelectionRef.current.end ?? lastSelectionRef.current.start
            );
          } catch {
            // Some input types (email/number/date) do not support setSelectionRange
          }
        }
      }
    }, 15);
  }, []);

  useEffect(() => {
    if (!active || confirmOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        requestCancel();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [active, confirmOpen, requestCancel]);

  return {
    confirmOpen,
    requestCancel,
    confirmYes,
    cancelNo,
  };
}
