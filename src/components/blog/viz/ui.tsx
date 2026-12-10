"use client";

import { useEffect, useRef, useState } from "react";
import s from "./viz.module.scss";

export { s };

export function Frame({
  kicker = "fig",
  title,
  live,
  caption,
  children,
}: {
  kicker?: string;
  title: string;
  live?: string | false;
  caption?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <figure className={s.fig}>
      <div className={s.head}>
        <span className={s.kicker}>▚ {kicker}</span>
        <span className={s.title}>{title}</span>
        {live && <span className={s.live}>{live}</span>}
      </div>
      <div className={s.body}>{children}</div>
      {caption && <figcaption className={s.cap}>{caption}</figcaption>}
    </figure>
  );
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  format = (v: number) => String(v),
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
}) {
  return (
    <label className={s.slider}>
      <span className={s.sliderTop}>
        {label}
        <b>{format(value)}</b>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}

export function Seg<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { v: string; l: string }[];
  value: T;
  onChange: (v: never) => void;
  label?: string;
}) {
  return (
    <div className={s.seg} role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.v}
          type="button"
          className={`${s.segBtn} ${o.v === value ? s.segOn : ""}`}
          aria-pressed={o.v === value}
          onClick={() => onChange(o.v as never)}
        >
          {o.l}
        </button>
      ))}
    </div>
  );
}

export function Btn({
  children,
  onClick,
  amber,
}: {
  children: React.ReactNode;
  onClick: () => void;
  amber?: boolean;
}) {
  return (
    <button type="button" className={`${s.btn} ${amber ? s.btnAmber : ""}`} onClick={onClick}>
      {children}
    </button>
  );
}

export function Stats({
  items,
}: {
  items: { l: string; v: React.ReactNode; tone?: "good" | "bad" }[];
}) {
  return (
    <div className={s.stats}>
      {items.map((it) => (
        <div key={it.l} className={s.stat}>
          <span>{it.l}</span>
          <b className={it.tone ? s[it.tone] : ""}>{it.v}</b>
        </div>
      ))}
    </div>
  );
}

/** setInterval that pauses when the figure is off screen or the tab is hidden. */
export function useTicker(cb: () => void, ms: number, running = true) {
  const saved = useRef(cb);
  saved.current = cb;
  const [visible, setVisible] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), {
      rootMargin: "80px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!running || !visible) return;
    const id = setInterval(() => {
      if (!document.hidden) saved.current();
    }, ms);
    return () => clearInterval(id);
  }, [ms, running, visible]);

  return ref;
}

/** Small deterministic PRNG so server and client render the same thing. */
export function rng(seed = 7) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}
