"use client";

import { useEffect, useRef } from "react";

/**
 * A small amber square that trails the pointer. Over anything with
 * `data-cursor="Label"` it grows into a tag showing that label; over other
 * links and buttons it grows a little; over text fields it hides.
 * Mouse and trackpad only: touch devices never see it.
 */
export function Cursor() {
  const el = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    if (!fine.matches || !el.current || !label.current) return;
    const box = el.current;
    const text = label.current;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let x = -100, y = -100, tx = -100, ty = -100;
    let raf = 0;
    let state = "";

    const tick = () => {
      const k = still ? 1 : 0.24;
      x += (tx - x) * k;
      y += (ty - y) * k;
      box.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.1 ? requestAnimationFrame(tick) : 0;
    };

    const set = (next: string, words = "") => {
      if (next === state && text.textContent === words) return;
      state = next;
      box.dataset.state = next;
      if (words) text.textContent = words;
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      tx = e.clientX;
      ty = e.clientY;
      if (box.dataset.hidden) {
        x = tx;
        y = ty;
        delete box.dataset.hidden;
      }
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const onOver = (e: PointerEvent) => {
      const t = e.target as Element | null;
      if (!t?.closest) return;
      const tagged = t.closest<HTMLElement>("[data-cursor]");
      if (tagged) return set("label", tagged.dataset.cursor || "");
      if (t.closest("input, textarea, select, [contenteditable]")) return set("off");
      if (t.closest("a, button, [role='button'], label, summary")) return set("link");
      set("");
    };

    const away = () => {
      box.dataset.hidden = "1";
    };
    const onOut = (e: PointerEvent) => {
      if (!e.relatedTarget) away();
    };
    const onDown = () => box.setAttribute("data-down", "");
    const onUp = () => box.removeAttribute("data-down");

    document.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerover", onOver);
    document.addEventListener("pointerout", onOut);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("pointerup", onUp);
    window.addEventListener("blur", away);
    box.dataset.ready = "1";

    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("pointerout", onOut);
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("pointerup", onUp);
      window.removeEventListener("blur", away);
    };
  }, []);

  return (
    <div ref={el} className="e-cursor" data-hidden="1" aria-hidden>
      <span className="e-cursor-box">
        <span ref={label} className="e-cursor-label" />
      </span>
    </div>
  );
}
