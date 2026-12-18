"use client";

import { useEffect } from "react";
import { play } from "./sound";

const HOT = "a, button, [role='button'], summary, label[for]";

/** Ticks on hovering links and buttons, a click on press. Silent unless sound is on. */
export function SoundFx() {
  useEffect(() => {
    let lastEl: Element | null = null;
    let lastAt = 0;
    const onOver = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const el = (e.target as Element | null)?.closest?.(HOT);
      if (!el || el === lastEl || el.contains(e.relatedTarget as Node | null)) return;
      lastEl = el;
      const now = performance.now();
      if (now - lastAt < 70) return;
      lastAt = now;
      play("tick");
    };
    const onOut = (e: PointerEvent) => {
      const el = (e.target as Element | null)?.closest?.(HOT);
      if (el && el === lastEl && !el.contains(e.relatedTarget as Node | null)) lastEl = null;
    };
    const onDown = (e: PointerEvent) => {
      if ((e.target as Element | null)?.closest?.(HOT)) play("click");
    };
    document.addEventListener("pointerover", onOver);
    document.addEventListener("pointerout", onOut);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("pointerout", onOut);
      document.removeEventListener("pointerdown", onDown);
    };
  }, []);
  return null;
}
