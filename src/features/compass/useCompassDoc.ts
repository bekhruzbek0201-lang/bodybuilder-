import { useEffect, useRef, useState } from "react";
import { db } from "@/lib/life/db";
import type { CompassKind } from "@/lib/life/types";

/** Single free-text compass document (philosophy, future self) with debounced autosave. */
export function useCompassDoc(kind: Extract<CompassKind, "philosophy" | "futureSelf">) {
  const [text, setText] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const dirty = useRef(false);

  useEffect(() => {
    let alive = true;
    void db.compass.get(kind).then((row) => alive && setText(row?.note ?? ""));
    return () => {
      alive = false;
    };
  }, [kind]);

  useEffect(() => {
    if (text === null || !dirty.current) return;
    const timer = window.setTimeout(() => {
      void db.compass
        .put({ id: kind, kind, title: "", note: text, order: 0, updatedAt: Date.now() })
        .then(() => {
          setSaved(true);
          window.setTimeout(() => setSaved(false), 1400);
        });
    }, 450);
    return () => window.clearTimeout(timer);
  }, [text, kind]);

  return {
    text,
    saved,
    setText(next: string) {
      dirty.current = true;
      setText(next);
    },
  };
}
