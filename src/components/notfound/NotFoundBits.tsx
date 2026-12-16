"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

/** The path the visitor asked for, shown like a request line. */
export function RequestedPath({ className }: { className?: string }) {
  const pathname = usePathname();
  const [path, setPath] = useState<string | null>(null);
  // render after mount so server and client HTML match
  useEffect(() => setPath(pathname), [pathname]);
  if (!path) return null;
  return <span className={className}>GET {path}</span>;
}

/** A small amber square that eases after the pointer. Mouse only, and off for reduced motion. */
export function TrailingSquare({ className }: { className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const target = { x: 0, y: 0 };
    const pos = { x: 0, y: 0 };
    let seen = false;
    let raf = 0;

    const onMove = (e: PointerEvent) => {
      const box = el.parentElement!.getBoundingClientRect();
      target.x = e.clientX - box.left;
      target.y = e.clientY - box.top;
      if (!seen) {
        pos.x = target.x;
        pos.y = target.y;
        seen = true;
        el.style.opacity = "1";
      }
    };
    const onLeave = () => {
      seen = false;
      el.style.opacity = "0";
    };
    const tick = () => {
      pos.x += (target.x - pos.x) * 0.12;
      pos.y += (target.y - pos.y) * 0.12;
      el.style.transform = `translate3d(${pos.x + 18}px, ${pos.y + 18}px, 0)`;
      raf = requestAnimationFrame(tick);
    };

    window.addEventListener("pointermove", onMove);
    document.documentElement.addEventListener("pointerleave", onLeave);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return <span ref={ref} className={className} aria-hidden />;
}
