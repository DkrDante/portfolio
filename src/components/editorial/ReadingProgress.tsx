"use client";

import { useEffect, useRef } from "react";

/** A thin amber line under the header that fills as you read the article. */
export function ReadingProgress({ target = "article.e-prose" }: { target?: string }) {
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = document.querySelector<HTMLElement>(target);
    const b = bar.current;
    if (!el || !b) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const total = r.height - window.innerHeight * 0.6;
      const done = Math.min(1, Math.max(0, (window.innerHeight * 0.4 - r.top) / Math.max(1, total)));
      b.style.transform = `scaleX(${done.toFixed(4)})`;
      b.dataset.on = done > 0 && done < 1 ? "1" : "";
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
  }, [target]);

  return <div ref={bar} className="e-progress" aria-hidden />;
}
