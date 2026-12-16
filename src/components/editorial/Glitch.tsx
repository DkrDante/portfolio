"use client";

import { useEffect } from "react";

const TARGETS = "[data-glitch], h1.e-display";
const FRAMES = 6;
const FRAME_MS = 45;
const COOLDOWN_MS = 700;

/**
 * Scanline tear on hover: the text is cut into thin horizontal slices that
 * jump sideways for a few frames, then settle. Works on any markup marked
 * `data-glitch` (and the big page titles), by drawing sliced copies on top
 * while the original is hidden. Mouse only; reduced motion skips it.
 */
export function Glitch() {
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const last = new WeakMap<Element, number>();

    const burst = (el: HTMLElement) => {
      const now = performance.now();
      if (still.matches || now - (last.get(el) ?? 0) < COOLDOWN_MS || el.dataset.glitching) return;
      last.set(el, now);
      el.dataset.glitching = "1";

      const cs = getComputedStyle(el);
      if (cs.position === "static") el.style.position = "relative";

      const layer = document.createElement("span");
      layer.className = "e-glitch-layer";
      layer.setAttribute("aria-hidden", "true");

      // one sliced copy per band; together they cover the whole height
      const bands = 7 + Math.floor(Math.random() * 5);
      const cuts = Array.from({ length: bands - 1 }, () => Math.random() * 100).sort((a, b) => a - b);
      const edges = [0, ...cuts, 100];
      const slices: HTMLElement[] = [];
      for (let i = 0; i < bands; i++) {
        const s = document.createElement("span");
        s.className = "e-glitch-slice";
        for (const k of ["display", "flexDirection", "flexWrap", "alignItems", "justifyContent", "gap", "textAlign", "padding", "whiteSpace"] as const) {
          s.style[k] = cs[k];
        }
        s.innerHTML = el.innerHTML;
        s.style.clipPath = `inset(${edges[i]}% 0 ${100 - edges[i + 1]}% 0)`;
        layer.appendChild(s);
        slices.push(s);
      }
      el.appendChild(layer);
      el.classList.add("is-glitch");

      let f = 0;
      const step = () => {
        const size = parseFloat(cs.fontSize) || 40;
        const amp = Math.min(18, size * 0.09) * (1 - f / FRAMES);
        slices.forEach((s) => {
          const move = Math.random() < 0.45;
          s.style.transform = move ? `translateX(${((Math.random() * 2 - 1) * amp).toFixed(1)}px)` : "";
        });
        if (++f <= FRAMES) window.setTimeout(step, FRAME_MS);
        else {
          layer.remove();
          el.classList.remove("is-glitch");
          delete el.dataset.glitching;
        }
      };
      step();
    };

    const onOver = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const el = (e.target as Element | null)?.closest?.<HTMLElement>(TARGETS);
      if (!el || el.contains(e.relatedTarget as Node | null)) return;
      burst(el);
    };

    document.addEventListener("pointerover", onOver);
    return () => document.removeEventListener("pointerover", onOver);
  }, []);

  return null;
}
