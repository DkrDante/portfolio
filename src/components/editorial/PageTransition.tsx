"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { play } from "./sound";

const STRIPS = 6;
const COVER_MS = 520;
const MAX_WAIT_MS = 6000;

/**
 * Page change: strips rise to cover the page with the destination shown as a
 * path, the route changes underneath, then the strips lift away one by one.
 * Handles clicks on same-site links only; modified clicks, new tabs, hash
 * jumps on the same page and reduced motion all skip it.
 */
export function PageTransition() {
  const router = useRouter();
  const pathname = usePathname();
  const root = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const pending = useRef<{ to: string; covered: Promise<void>; timer: number } | null>(null);
  const first = useRef(true);

  // reveal once the new route has rendered
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const p = pending.current;
    if (!p) return;
    pending.current = null;
    window.clearTimeout(p.timer);
    p.covered.then(() => requestAnimationFrame(() => reveal()));
  }, [pathname]);

  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (still.matches || pending.current) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || !a.href || a.hasAttribute("download")) return;
      if (a.target && a.target !== "_self") return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      // feeds, images and API routes are not pages
      if (/\.(xml|json|png|jpe?g|webp|svg|pdf|txt)$/i.test(url.pathname) || url.pathname.startsWith("/api/")) return;
      if (url.pathname === location.pathname) return;

      // next/link skips its own navigation when the click is already handled
      e.preventDefault();
      go(url.pathname + url.search + url.hash);
    };

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function go(to: string) {
    const el = root.current;
    if (!el) return router.push(to);
    if (label.current) label.current.textContent = `cd ${to.split(/[?#]/)[0]}`;
    el.dataset.state = "cover";
    play("page");
    const covered = new Promise<void>((r) => window.setTimeout(r, COVER_MS));
    // never leave someone stuck behind the cover on a slow network
    const timer = window.setTimeout(() => {
      pending.current = null;
      reveal();
    }, MAX_WAIT_MS);
    pending.current = { to, covered, timer };
    covered.then(() => router.push(to));
  }

  function reveal() {
    const el = root.current;
    if (!el || el.dataset.state !== "cover") return;
    el.dataset.state = "reveal";
    window.setTimeout(() => {
      if (el.dataset.state === "reveal") el.dataset.state = "";
    }, 900);
  }

  return (
    <div ref={root} className="e-pt" aria-hidden>
      {Array.from({ length: STRIPS }, (_, i) => (
        <span key={i} className="e-pt-strip" style={{ "--i": i } as React.CSSProperties} />
      ))}
      <span ref={label} className="e-pt-label" />
    </div>
  );
}
