"use client";

import { useEffect, useState } from "react";
import styles from "./Toc.module.scss";

/** Sticky contents list; marks the section being read. */
export function Toc({
  items,
  label,
  numbered = false,
}: {
  items: { id: string; text: string }[];
  label: string;
  numbered?: boolean;
}) {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const els = items.map((i) => document.getElementById(i.id)).filter(Boolean) as HTMLElement[];
    if (!els.length) return;
    const onScroll = () => {
      const line = window.innerHeight * 0.3;
      let current: string | null = null;
      for (const el of els) if (el.getBoundingClientRect().top < line) current = el.id;
      setActive(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [items]);

  if (items.length < 2) return null;

  return (
    <nav className={styles.toc} aria-label={label}>
      <span className="e-label">{label}</span>
      <ol>
        {items.map((i, n) => (
          <li key={i.id}>
            <a href={`#${i.id}`} aria-current={active === i.id ? "location" : undefined}>
              {numbered && <span className={styles.num}>{String(n + 1).padStart(2, "0")}</span>}
              {i.text}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
