"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./SlitPortrait.module.scss";

type Props = {
  src: string;
  className?: string;
  /** horizontal anchor of the image inside the box, 0 = left, 1 = right */
  alignX?: number;
  /** image height relative to the box height */
  scale?: number;
};

type Strip = { y: number; h: number; phase: number; speed: number; amp: number; tear: number; ghost: boolean };

const rand = (a: number, b: number) => a + Math.random() * (b - a);

/**
 * The portrait as material: cut into horizontal strips that drift on
 * their own, tear sideways under a moving pointer and mend behind it.
 * Black in the image blends into the page (mix-blend-mode: lighten).
 */
export function SlitPortrait({ src, className = "", alignX = 0.5, scale = 1 }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const box = wrap.current;
    const cv = canvas.current;
    if (!box || !cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const img = new Image();
    img.decoding = "async";
    img.src = src;

    let strips: Strip[] = [];
    let W = 0;
    let H = 0;
    let dpr = 1;
    let raf = 0;
    let visible = true;
    let t0 = performance.now();
    const ptr = { x: -1e4, y: -1e4, vx: 0, lastX: 0, active: false };
    let glitch = { at: 0, y: 0, h: 0, off: 0 };

    const build = () => {
      const r = box.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(1, Math.round(r.width * dpr));
      H = Math.max(1, Math.round(r.height * dpr));
      cv.width = W;
      cv.height = H;
      strips = [];
      let y = 0;
      while (y < H) {
        const h = Math.round(rand(3, 24) * dpr);
        strips.push({
          y,
          h,
          phase: rand(0, Math.PI * 2),
          speed: rand(0.15, 0.7),
          amp: rand(1, 9) * dpr,
          tear: 0,
          ghost: Math.random() < 0.13,
        });
        y += h;
      }
    };

    const draw = (now: number) => {
      if (!img.complete || !img.naturalWidth) return;
      const t = (now - t0) / 1000;
      ctx.clearRect(0, 0, W, H);

      const ih = H * scale;
      const iw = (img.naturalWidth / img.naturalHeight) * ih;
      const ix = (W - iw) * alignX;
      const iy = (H - ih) / 2;

      // an occasional band that jumps, then settles
      if (!still && now > glitch.at) {
        glitch = { at: now + rand(1600, 4200), y: rand(0.2, 0.8) * H, h: rand(20, 90) * dpr, off: rand(-60, 60) * dpr };
      }
      const gLeft = Math.max(0, (glitch.at - now) / 4200);

      for (const s of strips) {
        if (s.y + s.h < iy || s.y > iy + ih) continue;
        if (!still) {
          const d = Math.abs(s.y + s.h / 2 - ptr.y * dpr);
          const reach = 150 * dpr;
          if (ptr.active && d < reach) s.tear += ptr.vx * dpr * 0.45 * (1 - d / reach);
          s.tear *= 0.93; // mend
        }
        let off = still ? Math.sin(s.phase) * s.amp : Math.sin(t * s.speed + s.phase) * s.amp + s.tear;
        if (!still && s.y > glitch.y && s.y < glitch.y + glitch.h) off += glitch.off * gLeft * gLeft;

        const sy = ((s.y - iy) / ih) * img.naturalHeight;
        const sh = (s.h / ih) * img.naturalHeight;
        ctx.globalAlpha = s.ghost ? 0.28 : 1;
        ctx.drawImage(img, 0, sy, img.naturalWidth, sh, ix + off, s.y, iw, s.h);
      }
      ctx.globalAlpha = 1;
      ptr.vx *= 0.85;
    };

    const loop = (now: number) => {
      draw(now);
      if (!still && visible) raf = requestAnimationFrame(loop);
    };

    const onMove = (e: PointerEvent) => {
      const r = box.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      ptr.active = y > -40 && y < r.height + 40;
      ptr.vx = ptr.lastX ? x - ptr.lastX : 0;
      ptr.lastX = x;
      ptr.x = x;
      ptr.y = y;
    };

    const io = new IntersectionObserver(([e]) => {
      const was = visible;
      visible = e.isIntersecting && document.visibilityState === "visible";
      if (visible && !was && !still) raf = requestAnimationFrame(loop);
    });
    const onVis = () => {
      const was = visible;
      visible = document.visibilityState === "visible";
      if (visible && !was && !still) raf = requestAnimationFrame(loop);
    };
    const ro = new ResizeObserver(() => {
      build();
      if (still) draw(performance.now());
    });

    img.onload = () => {
      build();
      setLive(true);
      t0 = performance.now();
      if (still) draw(t0);
      else raf = requestAnimationFrame(loop);
    };

    ro.observe(box);
    io.observe(box);
    document.addEventListener("visibilitychange", onVis);
    if (!still) window.addEventListener("pointermove", onMove, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pointermove", onMove);
    };
  }, [src, alignX, scale]);

  return (
    <div ref={wrap} className={`${styles.wrap} ${className}`} aria-hidden>
      {/* still frame for the server HTML and until the canvas is ready */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        className={`${styles.still} ${live ? styles.hide : ""}`}
        style={{ objectPosition: `${alignX * 100}% 50%`, height: `${scale * 100}%`, top: `${(1 - scale) * 50}%` }}
      />
      <canvas ref={canvas} className={styles.canvas} />
    </div>
  );
}
