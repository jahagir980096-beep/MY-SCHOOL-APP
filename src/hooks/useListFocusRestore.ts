import { useCallback, useEffect, useRef, useState } from 'react';

interface SavedListState {
  scrollTop: number;
  selectedId: string | null;
  selectedIndex: number;
}

const listStateStore = new Map<string, SavedListState>();

/**
 * Reusable hook that preserves exact scroll position, selected item highlight,
 * and keyboard focus across drill-down -> Back navigation.
 * Pressing ArrowDown / ArrowUp after returning Back advances cleanly from the
 * exact previously clicked row without jumping back to the first item.
 */
export function useListFocusRestore<T extends { id: string }>(
  listKey: string,
  items: T[],
  onActivate?: (item: T) => void
) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Map<string, HTMLElement>>(new Map());
  const saved = listStateStore.get(listKey);

  const [focusedId, setFocusedId] = useState<string | null>(saved?.selectedId ?? null);

  const registerItemRef = useCallback((id: string) => {
    return (el: HTMLElement | null) => {
      if (el) itemRefs.current.set(id, el);
      else itemRefs.current.delete(id);
    };
  }, []);

  const savePosition = useCallback(
    (id: string) => {
      const idx = items.findIndex((i) => i.id === id);
      const scrollTop = containerRef.current?.scrollTop ?? window.scrollY;
      listStateStore.set(listKey, {
        scrollTop,
        selectedId: id,
        selectedIndex: idx >= 0 ? idx : 0,
      });
      setFocusedId(id);
    },
    [items, listKey]
  );

  // Restore scroll and focus when mounting back into the list view
  useEffect(() => {
    const state = listStateStore.get(listKey);
    if (!state || items.length === 0) return;

    const targetItem =
      items.find((i) => i.id === state.selectedId) ??
      items[Math.min(state.selectedIndex, items.length - 1)];

    if (!targetItem) return;

    const frame = window.requestAnimationFrame(() => {
      if (containerRef.current && containerRef.current.scrollHeight > containerRef.current.clientHeight) {
        containerRef.current.scrollTop = state.scrollTop;
      } else if (state.scrollTop > 0) {
        window.scrollTo({ top: state.scrollTop, behavior: 'instant' as ScrollBehavior });
      }

      const el = itemRefs.current.get(targetItem.id);
      if (el) {
        el.focus({ preventScroll: true });
      }
      setFocusedId(targetItem.id);
    });

    return () => window.cancelAnimationFrame(frame);
  }, [listKey, items.length]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent, currentId: string) => {
      const idx = items.findIndex((i) => i.id === currentId);
      if (idx === -1) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        const next = items[Math.min(idx + 1, items.length - 1)];
        if (next) {
          savePosition(next.id);
          itemRefs.current.get(next.id)?.focus();
          itemRefs.current.get(next.id)?.scrollIntoView({ block: 'nearest' });
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        const prev = items[Math.max(idx - 1, 0)];
        if (prev) {
          savePosition(prev.id);
          itemRefs.current.get(prev.id)?.focus();
          itemRefs.current.get(prev.id)?.scrollIntoView({ block: 'nearest' });
        }
      } else if (e.key === 'Enter' && onActivate) {
        e.preventDefault();
        savePosition(currentId);
        onActivate(items[idx]);
      }
    },
    [items, onActivate, savePosition]
  );

  return {
    containerRef,
    focusedId,
    registerItemRef,
    savePosition,
    handleKeyDown,
  };
}
