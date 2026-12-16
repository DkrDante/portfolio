"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Fades `.e-reveal` elements in as they scroll into view. Content is only
 * hidden after this runs (html[data-reveal]), so the server HTML always
 * shows everything.
 */
export function RevealObserver() {
  const pathname = usePathname();

  useEffect(() => {
    const root = document.documentElement;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.01 },
    );

    // per run, so a re-run (route change, StrictMode) watches everything again
    const watched = new WeakSet<Element>();
    const scan = () => {
      document.querySelectorAll<HTMLElement>(".e-reveal:not(.is-in)").forEach((el) => {
        if (watched.has(el)) return;
        watched.add(el);
        // anything already on screen shows at once, without a flash
        const r = el.getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) el.classList.add("is-in");
        else io.observe(el);
      });
    };

    scan();
    root.setAttribute("data-reveal", "");
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, [pathname]);

  return null;
}
