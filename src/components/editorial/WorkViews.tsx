"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import styles from "./WorkViews.module.scss";

export type WorkItem = {
  slug: string;
  href: string;
  name: string;
  tagline: string;
  summary: string;
  kind: string;
  year: string;
  wip: boolean;
  image?: string;
  /** rendered on the server: the cover or typographic tile */
  art: ReactNode;
};

/** Editorial (large blocks) or Index (table) view of the projects. */
export function WorkViews({ items }: { items: WorkItem[] }) {
  const [view, setView] = useState<"editorial" | "index">("editorial");

  // remember the choice for the session
  useEffect(() => {
    const v = sessionStorage.getItem("work-view");
    if (v === "index" || v === "editorial") setView(v);
  }, []);
  const choose = (v: "editorial" | "index") => {
    setView(v);
    sessionStorage.setItem("work-view", v);
  };

  return (
    <>
      <div className={styles.switch} role="group" aria-label="Layout">
        {(["editorial", "index"] as const).map((v) => (
          <button key={v} type="button" aria-pressed={view === v} onClick={() => choose(v)}>
            {v === "editorial" ? "Editorial" : "Index"}
          </button>
        ))}
        <span className="e-label">{items.length} projects</span>
      </div>
      {view === "editorial" ? <Editorial items={items} /> : <IndexView items={items} />}
    </>
  );
}

function Editorial({ items }: { items: WorkItem[] }) {
  return (
    <ol className={styles.blocks}>
      {items.map((p, i) => (
        <li key={p.slug} className={`${styles.block} ${i % 2 ? styles.flip : ""}`}>
          <Link href={p.href} className={`${styles.blockArt} e-reveal`} aria-label={`${p.name}: view project`} data-cursor="View">
            {p.art}
          </Link>
          <div className={`${styles.blockText} e-reveal`} style={{ "--d": "0.08s" } as React.CSSProperties}>
            <span className="e-label">
              <b>{String(i + 1).padStart(2, "0")}</b> / {p.kind}
            </span>
            <h2 className={styles.blockName}>
              <Link href={p.href}>{p.name}</Link>
            </h2>
            {p.tagline && <p className={styles.blockTag}>{p.tagline}</p>}
            <p className="e-body-text">{p.summary}</p>
            <span className="e-label">
              {p.wip ? (
                <>
                  <i className={styles.live} aria-hidden /> In progress
                </>
              ) : (
                p.year
              )}
            </span>
          </div>
        </li>
      ))}
    </ol>
  );
}

function IndexView({ items }: { items: WorkItem[] }) {
  const [hover, setHover] = useState<WorkItem | null>(null);
  const preview = useRef<HTMLDivElement>(null);
  const target = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const el = preview.current;
    if (!el || !window.matchMedia("(pointer: fine)").matches) return;
    let raf = 0;
    const pos = { x: 0, y: 0 };
    const onMove = (e: PointerEvent) => {
      target.current = { x: e.clientX, y: e.clientY };
    };
    const tick = () => {
      pos.x += (target.current.x - pos.x) * 0.15;
      pos.y += (target.current.y - pos.y) * 0.15;
      el.style.transform = `translate3d(${pos.x + 28}px, ${pos.y - 90}px, 0)`;
      raf = requestAnimationFrame(tick);
    };
    window.addEventListener("pointermove", onMove);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <>
      <div className={styles.tableHead} aria-hidden>
        <span className="e-label">No.</span>
        <span className="e-label">Project</span>
        <span className="e-label">Area</span>
        <span className="e-label">Year</span>
      </div>
      <ol className={styles.table} onMouseLeave={() => setHover(null)} data-hb>
        {items.map((p, i) => (
          <li key={p.slug} data-row>
            <Link href={p.href} data-cursor="View" onMouseEnter={() => setHover(p)} onFocus={() => setHover(p)} onBlur={() => setHover(null)}>
              <span className="e-label">{String(i + 1).padStart(2, "0")}</span>
              <span className={styles.rowName}>
                {p.name}
                {p.tagline && <span className={styles.rowTag}>{p.tagline}</span>}
              </span>
              <span className={styles.rowKind}>{p.kind}</span>
              <span className={`${styles.rowYear} e-label`}>{p.wip ? "In progress" : p.year}</span>
            </Link>
          </li>
        ))}
      </ol>
      <div ref={preview} className={`${styles.preview} ${hover ? styles.previewOn : ""}`} aria-hidden>
        {hover?.art}
      </div>
    </>
  );
}
