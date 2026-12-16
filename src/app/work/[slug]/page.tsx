import { notFound } from "next/navigation";
import { CustomMDX } from "@/components/mdx";
import { getPosts } from "@/app/utils/utils";
import Link from "next/link";
import { getProjects, headings, readMins } from "@/components/editorial/data";
import { ProjectArt } from "@/components/editorial/ProjectArt";
import { Toc } from "@/components/editorial/Toc";
import { CountUp } from "@/components/editorial/CountUp";
import { ReadingProgress } from "@/components/editorial/ReadingProgress";
import styles from "./project.module.scss";
import { baseURL } from "@/app/resources";
import { person } from "@/app/resources/content";
import ScrollToHash from "@/components/ScrollToHash";

interface WorkParams {
  params: {
    slug: string;
  };
}

// only the posts that exist; anything else is a real 404
export const dynamicParams = false;

export async function generateStaticParams(): Promise<{ slug: string }[]> {
  const posts = getPosts(["src", "app", "work", "projects"]);
  return posts.map((post) => ({
    slug: post.slug,
  }));
}

export function generateMetadata({ params: { slug } }: WorkParams) {
  let post = getPosts(["src", "app", "work", "projects"]).find((post) => post.slug === slug);

  if (!post) {
    return;
  }

  let {
    title,
    publishedAt: publishedTime,
    summary: description,
    images,
    image,
    team,
  } = post.metadata;
  let ogImage = image ? `https://${baseURL}${image}` : `https://${baseURL}/og?title=${encodeURIComponent(title)}`;

  return {
    title,
    description,
    images,
    team,
    alternates: { canonical: `https://${baseURL}/work/${post.slug}` },
    openGraph: {
      title,
      description,
      type: "article",
      publishedTime,
      url: `https://${baseURL}/work/${post.slug}`,
      images: [
        {
          url: ogImage,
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

export default function Project({ params }: WorkParams) {
  const projects = getProjects();
  const i = projects.findIndex((p) => p.slug === params.slug);
  if (i < 0) notFound();
  const p = projects[i];
  const next = projects[(i + 1) % projects.length];
  const toc = headings(p.content);
  // some write-ups number their own sections ("1. Why"); don't number them twice
  const selfNumbered = toc.length > 0 && toc.every((t) => /^\d+[.)]\s/.test(t.text));

  return (
    <>
      <script
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "CreativeWork",
            headline: p.title,
            datePublished: p.date,
            dateModified: p.date,
            description: p.summary,
            image: p.image ? `https://${baseURL}${p.image}` : `https://${baseURL}/og?title=${encodeURIComponent(p.title)}`,
            url: `https://${baseURL}${p.href}`,
            author: { "@type": "Person", name: person.name },
          }),
        }}
      />

      <section className={`${styles.head} e-sec`} data-tone="dark">
        <div className={`${styles.headGrid} e-wrap`}>
          <div className={styles.headMain}>
            <Link href="/work" className={`${styles.back} e-label`}>
              <span aria-hidden>←</span> All projects
            </Link>
            <span className="e-label e-reveal">
              <b>{String(i + 1).padStart(2, "0")}</b> / Project
            </span>
            <h1 className={`${styles.title} e-display e-reveal`}>
              {p.name}
              <span className="e-dot" aria-hidden />
            </h1>
            {p.tagline && <p className={`${styles.tagline} e-lede e-reveal`}>{p.tagline}</p>}
          </div>
          <dl className={`${styles.meta} e-reveal`} style={{ "--d": "0.12s" } as React.CSSProperties}>
            <div>
              <dt className="e-label">Status</dt>
              <dd>
                <i className={p.wip ? styles.live : styles.done} aria-hidden /> {p.wip ? "In progress" : "Complete"}
              </dd>
            </div>
            <div>
              <dt className="e-label">Year</dt>
              <dd>{p.year}</dd>
            </div>
            <div>
              <dt className="e-label">Area</dt>
              <dd>{p.kind}</dd>
            </div>
            <div>
              <dt className="e-label">Read</dt>
              <dd>{readMins(p.content)} min</dd>
            </div>
            {p.link && (
              <div>
                <dt className="e-label">Source</dt>
                <dd>
                  <a href={p.link} target="_blank" rel="noreferrer">
                    {p.link.replace(/^https?:\/\/(www\.)?/, "")} <span aria-hidden>↗</span>
                  </a>
                </dd>
              </div>
            )}
          </dl>
        </div>
        <div className="e-wrap">
          <p className={`${styles.summary} e-body-text e-reveal`}>{p.summary}</p>
        </div>
      </section>

      {p.glance.length > 0 && (
        <section className={`${styles.glanceSec} e-sec`} data-tone="dark">
          <div className="e-wrap">
            <div className="e-ruler">
              <span className="e-label">At a glance</span>
              <span className="e-label">From the write-up below</span>
            </div>
            <ul className={styles.glance}>
              {p.glance.map((g, n) => (
                <li key={g.value + n} className="e-reveal" style={{ "--d": `${n * 0.08}s` } as React.CSSProperties}>
                  <span className={styles.glanceValue}>
                    <CountUp value={g.value} />
                  </span>
                  <span className={styles.glanceLabel}>{g.label}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {p.image && (
        <section className={styles.coverSec} data-tone="dark">
          <div className="e-wrap e-reveal">
            <ProjectArt project={p} priority sizes="100vw" className={styles.cover} />
          </div>
        </section>
      )}

      <section className={`${styles.bodySec} e-sec`} data-tone="dark">
        <div className={`${styles.bodyGrid} e-wrap`}>
          <aside className={styles.side}>
            <Toc items={toc} label="The record" numbered={!selfNumbered} />
          </aside>
          <article className={selfNumbered ? "e-prose" : "e-prose e-record"}>
            <CustomMDX source={p.content} />
          </article>
        </div>
      </section>

      {next && next.slug !== p.slug && (
        <section className={`${styles.nextSec} e-sec`} data-tone="dark">
          <Link href={next.href} className={`${styles.next} e-wrap`}>
            <span className="e-label">Next project</span>
            <span className={styles.nextName}>
              {next.name} <span className={styles.nextArr} aria-hidden>→</span>
            </span>
            <span className="e-label">{next.kind}</span>
          </Link>
        </section>
      )}
      <ScrollToHash />
      <ReadingProgress />
    </>
  );
}
