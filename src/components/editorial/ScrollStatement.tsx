"use client";

import { useEffect, useRef } from "react";
import styles from "./ScrollStatement.module.scss";

/**
 * A large sentence whose words light up one by one as it scrolls through
 * the viewport. Without JS (and in the server HTML) every word is lit.
 */
export function ScrollStatement({ text, as: Tag = "p", className = "" }: { text: string; as?: "p" | "h2"; className?: string }) {
  const ref = useRef<HTMLElement>(null);
  const words = text.split(/\s+/);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const spans = Array.from(el.querySelectorAll<HTMLSpanElement>("span[data-w]"));
    el.dataset.live = "";
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.25)));
      const lit = Math.round(p * spans.length);
      spans.forEach((s, i) => s.toggleAttribute("data-lit", i < lit));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <Tag ref={ref as never} className={`${styles.statement} ${className}`}>
      {words.map((w, i) => (
        <span key={i} data-w="">
          {w}
          {i < words.length - 1 ? " " : ""}
        </span>
      ))}
    </Tag>
  );
}
