"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./CardStack.module.scss";

const NAV = 56; // sticky header height
const GAP = 12; // breathing room above and below the deck

/**
 * Turns its <Card> children into a horizontal deck driven by vertical scroll.
 * The deck pins below the nav; scrolling slides the next card in from the
 * right over the current one, which recedes. A card taller than the viewport
 * scrolls through its own content before the next card arrives. Scrolling
 * settles on the nearest card when it stops.
 *
 * Before hydration, and for reduced motion, the cards are a plain vertical list.
 */
export function CardStack({
  children,
  deck: allowDeck = true,
}: {
  children: React.ReactNode;
  /** false: a plain vertical list with normal scrolling (no slide-in deck) */
  deck?: boolean;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const goToRef = useRef<(i: number) => void>(() => {});
  const [labels, setLabels] = useState<string[]>([]);
  const [active, setActive] = useState(0);
  const [deck, setDeck] = useState(false);

  useEffect(() => {
    if (!allowDeck) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setDeck(true);
  }, [allowDeck]);

  useEffect(() => {
    const track = trackRef.current;
    const view = viewRef.current;
    if (!track || !view) return;
    const cards = Array.from(view.querySelectorAll<HTMLElement>(":scope > .t-card"));
    if (!cards.length) return;
    setLabels(cards.map((c, i) => c.dataset.label || String(i + 1).padStart(2, "0")));

    const stickTop = () => (window.innerWidth <= 640 ? 52 : NAV) + GAP;

    // plain list: only track which card is on screen
    if (!deck) {
      const onScroll = () => {
        let current = 0;
        cards.forEach((c, i) => {
          if (c.getBoundingClientRect().top <= window.innerHeight * 0.5) current = i;
        });
        setActive(current);
      };
      goToRef.current = (i) => {
        const y = cards[i].getBoundingClientRect().top + window.scrollY - stickTop();
        window.scrollTo({ top: y, behavior: "auto" });
      };
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
      return () => window.removeEventListener("scroll", onScroll);
    }

    // deck geometry, in scroll pixels measured from the moment the deck pins
    let base = 0; // scrollY at which the deck pins
    let T = 0; // scroll length of one slide-in
    let avail = 0; // visible height of the pinned deck
    let starts: number[] = []; // s at which card i is fully in
    let extra: number[] = []; // how far a tall card scrolls through itself

    const layout = () => {
      const vh = window.innerHeight;
      const top = stickTop();
      avail = vh - top - GAP;
      view.style.top = `${top}px`;
      view.style.height = `${avail}px`;
      // widen the pinned view to the page while cards stay on the content column
      const pageW = document.documentElement.clientWidth;
      const inset = track.getBoundingClientRect().left;
      view.style.setProperty("--deck-w", `${pageW}px`);
      view.style.setProperty("--deck-inset", `${inset}px`);
      T = vh;
      extra = cards.map((c) => Math.max(0, c.offsetHeight - avail));
      starts = [];
      let acc = 0;
      cards.forEach((_, i) => {
        starts.push(acc);
        acc += extra[i] + T;
      });
      const total = acc - T; // no slide after the last card
      track.style.height = `${total + avail}px`;
      base = track.getBoundingClientRect().top + window.scrollY - top;
      onScroll();
    };

    const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const s = window.scrollY - base;
        const vw = window.innerWidth;
        const p = cards.map((_, i) => (i === 0 ? 1 : clamp((s - (starts[i] - T)) / T, 0, 1)));
        let current = 0;
        cards.forEach((c, i) => {
          const inP = p[i];
          const coverP = p[i + 1] ?? 0;
          const y = -clamp(s - starts[i], 0, extra[i]);
          const x = (1 - inP) * vw - coverP * 48;
          const scale = 1 - 0.06 * coverP;
          c.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
          c.style.transformOrigin = `50% ${-y + avail / 2}px`;
          c.style.setProperty("--cover", String(coverP * 0.65));
          // keep off-screen and fully covered cards out of tab order and paint
          c.style.visibility = inP === 0 || coverP === 1 ? "hidden" : "";
          if (inP >= 0.5) current = i;
        });
        setActive(current);
      });
    };

    // settle on the nearest card once scrolling stops
    // (a finished settle lands exactly on a target, so the next pass is a no-op)
    let settleTimer: ReturnType<typeof setTimeout> | undefined;
    const settle = () => {
      const s = window.scrollY - base;
      const total = starts[starts.length - 1] + extra[extra.length - 1];
      if (s < 0 || s > total) return; // above or below the deck
      const targets: number[] = [];
      for (let i = 0; i < cards.length; i++) {
        const a = starts[i];
        const b = starts[i] + extra[i];
        // inside a tall card: let the reader scroll freely
        if (b > a + 40 && s > a + 40 && s < b - 40) return;
        targets.push(a);
        if (b > a) targets.push(b);
      }
      const nearest = targets.reduce((m, t) => (Math.abs(t - s) < Math.abs(m - s) ? t : m), targets[0]);
      if (Math.abs(nearest - s) > 2) {
        window.scrollTo({ top: base + nearest, behavior: "smooth" });
      }
    };
    const onScrollEnd = () => {
      clearTimeout(settleTimer);
      settleTimer = setTimeout(settle, 140);
    };

    const scrollToCard = (i: number, within = 0, smooth = true) => {
      const s = starts[i] + clamp(within, 0, extra[i]);
      window.scrollTo({ top: base + s, behavior: smooth ? "smooth" : "auto" });
    };
    goToRef.current = (i) => scrollToCard(i);

    // in-page #links point into cards that are no longer in document flow
    const toTarget = (id: string, smooth: boolean) => {
      const el = document.getElementById(id);
      const card = el?.closest<HTMLElement>(".t-card");
      const i = card ? cards.indexOf(card) : -1;
      if (!el || i < 0) return false;
      const within = el.getBoundingClientRect().top - card!.getBoundingClientRect().top - 24;
      scrollToCard(i, within, smooth);
      return true;
    };
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest?.<HTMLAnchorElement>('a[href^="#"]');
      if (!a) return;
      const id = decodeURIComponent(a.getAttribute("href")!.slice(1));
      if (id && toTarget(id, true)) {
        e.preventDefault();
        history.replaceState(null, "", `#${id}`);
      }
    };

    layout();
    if (window.location.hash) toTarget(decodeURIComponent(window.location.hash.slice(1)), false);

    const ro = new ResizeObserver(layout);
    cards.forEach((c) => ro.observe(c));
    window.addEventListener("resize", layout);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("scroll", onScrollEnd, { passive: true });
    document.addEventListener("click", onClick);

    return () => {
      ro.disconnect();
      cancelAnimationFrame(raf);
      clearTimeout(settleTimer);
      window.removeEventListener("resize", layout);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("scroll", onScrollEnd);
      document.removeEventListener("click", onClick);
      track.style.height = "";
      view.style.top = "";
      view.style.height = "";
      view.style.removeProperty("--deck-w");
      view.style.removeProperty("--deck-inset");
      cards.forEach((c) => {
        c.style.transform = "";
        c.style.transformOrigin = "";
        c.style.visibility = "";
        c.style.removeProperty("--cover");
      });
    };
  }, [deck]);

  return (
    <>
      <div
        ref={trackRef}
        className={`${styles.stack} ${deck ? styles.deck : ""} ${allowDeck ? "" : styles.list}`}
      >
        <div ref={viewRef} className={styles.view}>
          {children}
        </div>
      </div>
      {labels.length > 1 && (
        <nav className={styles.pager} aria-label="Sections">
          <span className={`${styles.count} t-mono`}>
            {String(active + 1).padStart(2, "0")}
            <span className="t-dim">/{String(labels.length).padStart(2, "0")}</span>
          </span>
          {labels.map((l, i) => (
            <button
              key={l + i}
              type="button"
              className={`${styles.tick} ${i === active ? styles.on : ""}`}
              onClick={() => goToRef.current(i)}
              aria-label={`Go to ${l}`}
              aria-current={i === active ? "true" : undefined}
            >
              <span className={`${styles.label} t-caps`}>{l}</span>
            </button>
          ))}
        </nav>
      )}
    </>
  );
}

interface CardProps {
  children: React.ReactNode;
  label?: string;
  tone?: "night" | "panel" | "paper";
  id?: string;
  className?: string;
}

/** One page in a CardStack. */
export function Card({ children, label, tone = "panel", id, className = "" }: CardProps) {
  return (
    <section
      id={id}
      data-label={label}
      className={`t-card t-card--${tone} ${tone === "paper" ? "t-sheet" : ""} ${className}`}
    >
      {children}
    </section>
  );
}
