"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Counts the first number in a figure up from zero when it scrolls into view
 * ("400/10" → 0/10 … 400/10). Text without a number is shown as is.
 */
export function CountUp({ value, ms = 1100 }: { value: string; ms?: number }) {
  const m = value.match(/^(\D*)(\d+(?:\.\d+)?)(.*)$/);
  const [shown, setShown] = useState(value);
  const el = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!m || !el.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const [, pre, num, post] = m;
    const target = parseFloat(num);
    const dp = num.includes(".") ? num.split(".")[1].length : 0;
    setShown(`${pre}${(0).toFixed(dp)}${post}`);
    let raf = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const t0 = performance.now();
        const step = (t: number) => {
          const k = Math.min(1, (t - t0) / ms);
          const eased = 1 - Math.pow(1 - k, 3);
          setShown(`${pre}${(target * eased).toFixed(dp)}${post}`);
          if (k < 1) raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
      },
      { threshold: 0.6 },
    );
    io.observe(el.current);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, ms]);

  return (
    <span ref={el} aria-label={value}>
      <span aria-hidden>{shown}</span>
    </span>
  );
}
