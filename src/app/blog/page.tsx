import Link from "next/link";
import { getNotes, formatShort } from "@/components/editorial/data";
import { NotesArchive } from "@/components/editorial/NotesArchive";
import styles from "./blog.module.scss";
import { baseURL } from "@/app/resources";
import { blog, person } from "@/app/resources/content";

export async function generateMetadata() {
  const title = blog.title;
  const description = blog.description;
  const ogImage = `https://${baseURL}/og?title=${encodeURIComponent(title)}`;

  return {
    title,
    description,
    alternates: {
      canonical: `https://${baseURL}/blog`,
      types: { "application/rss+xml": "/blog/rss.xml" },
    },
    openGraph: {
      title,
      description,
      type: "website",
      url: `https://${baseURL}/blog`,
      images: [
        {
          url: ogImage,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
}

export default function Blog() {
  const notes = getNotes();
  const [latest] = notes;
  // Frontier AI first, then by size
  const counts = new Map<string, number>();
  notes.forEach((n) => counts.set(n.tag, (counts.get(n.tag) ?? 0) + 1));
  const tags = Array.from(counts.entries()).sort((a, b) =>
    a[0] === "Frontier AI" ? -1 : b[0] === "Frontier AI" ? 1 : b[1] - a[1],
  );
  const items = notes.map(({ content, ...n }) => ({ ...n, dateLabel: formatShort(n.date) }));

  return (
    <>
      <script
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Blog",
            headline: blog.title,
            description: blog.description,
            url: `https://${baseURL}/blog`,
            image: `https://${baseURL}/og?title=${encodeURIComponent(blog.title)}`,
            author: {
              "@type": "Person",
              name: person.name,
              image: { "@type": "ImageObject", url: `https://${baseURL}${person.avatar}` },
            },
          }),
        }}
      />

      <section className={`${styles.head} e-sec`} data-tone="light">
        <div className={`${styles.headGrid} e-wrap`}>
          <h1 className="e-display e-reveal">
            <span className="e-line">Engineering &amp;</span>
            <span className="e-line e-in1">
              research notes<span className="e-dot" aria-hidden />
            </span>
          </h1>
          <div className={`${styles.intro} e-reveal`} style={{ "--d": "0.1s" } as React.CSSProperties}>
            <p className="e-lede">Frontier training data and hard tasks, evals, RAG, agents, MLOps, and the failures that taught me something.</p>
            <span className="e-label">
              {notes.length} notes · {tags.length} topics ·{" "}
              <a href="/blog/rss.xml" className={styles.rss}>
                RSS
              </a>
            </span>
          </div>
        </div>
      </section>

      <section className={`${styles.latestSec} e-sec`} data-tone="light">
        <Link href={latest.href} className={`${styles.latest} e-wrap e-reveal`} data-cursor="Read">
          <span className={styles.latestMeta}>
            <span className="e-label">
              <b>{latest.n}</b> · Latest
            </span>
            <span className="e-label">{latest.tag}</span>
            <span className="e-label">
              {formatShort(latest.date)} · {latest.mins} min read
            </span>
          </span>
          <span className={styles.latestMain}>
            <span className={styles.latestTitle}>
              {latest.title}
              <span className={styles.arr} aria-hidden>
                {" "}
                →
              </span>
            </span>
            <span className={styles.latestSum}>{latest.summary}</span>
          </span>
        </Link>
      </section>

      <section className={`${styles.archive} e-sec`} data-tone="light">
        <div className="e-wrap">
          <NotesArchive notes={items} tags={tags} />
        </div>
      </section>
    </>
  );
}
