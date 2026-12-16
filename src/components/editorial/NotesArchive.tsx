"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import styles from "./NotesArchive.module.scss";

export type NoteItem = {
  slug: string;
  href: string;
  title: string;
  summary: string;
  tag: string;
  n: string;
  date: string;
  dateLabel: string;
  mins: number;
};

/** All notes, filterable by topic. */
export function NotesArchive({ notes, tags }: { notes: NoteItem[]; tags: [string, number][] }) {
  const [tag, setTag] = useState<string | null>(null);
  const shown = useMemo(() => (tag ? notes.filter((n) => n.tag === tag) : notes), [notes, tag]);

  return (
    <>
      <div className={styles.filters}>
        <span className="e-label">Archive</span>
        <div className={styles.chips} role="group" aria-label="Filter by topic">
          <button type="button" aria-pressed={tag === null} onClick={() => setTag(null)}>
            All <sup>{notes.length}</sup>
          </button>
          {tags.map(([t, c]) => (
            <button key={t} type="button" aria-pressed={tag === t} onClick={() => setTag(tag === t ? null : t)}>
              {t} <sup>{c}</sup>
            </button>
          ))}
        </div>
      </div>

      <ol className={styles.rows} aria-live="polite" data-hb>
        {shown.map((n) => (
          <li key={n.slug} data-row>
            <Link href={n.href} data-cursor="Read">
              <span className={styles.num}>
                <span className="e-label">{n.n}</span>
              </span>
              <span className={styles.main}>
                <span className={styles.title}>{n.title}</span>
                <span className={styles.sum}>{n.summary}</span>
              </span>
              <span className={`${styles.tag} e-label`}>{n.tag}</span>
              <span className={styles.when}>
                <span className="e-label">{n.dateLabel}</span>
                <span className="e-label">{n.mins} min read</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </>
  );
}
