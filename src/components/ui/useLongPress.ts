import { useRef, type PointerEvent } from "react";

export function useLongPress(onLongPress: () => void, ms = 480) {
  const timer = useRef<number | null>(null);
  const start = useRef<{ x: number; y: number } | null>(null);

  function clear() {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
    start.current = null;
  }

  return {
    onPointerDown(event: PointerEvent) {
      start.current = { x: event.clientX, y: event.clientY };
      timer.current = window.setTimeout(() => {
        onLongPress();
        clear();
      }, ms);
    },
    onPointerMove(event: PointerEvent) {
      if (!start.current) return;
      const dx = Math.abs(event.clientX - start.current.x);
      const dy = Math.abs(event.clientY - start.current.y);
      if (dx > 12 || dy > 12) clear();
    },
    onPointerUp: clear,
    onPointerLeave: clear,
    onContextMenu(event: { preventDefault: () => void }) {
      event.preventDefault();
    },
  };
}
