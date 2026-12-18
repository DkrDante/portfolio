import React from "react";
import Link from "next/link";
import { TaskPipeline } from "@/components/editorial/TaskPipeline";

import { SolveRateHistogram } from "@/components/home/SolveRateHistogram";
import { SlitPortrait } from "@/components/editorial/SlitPortrait";
import { ScrollStatement } from "@/components/editorial/ScrollStatement";
import { ProjectArt } from "@/components/editorial/ProjectArt";
import { getNotes, getProjects, formatShort } from "@/components/editorial/data";

import { baseURL } from "@/app/resources";
import { home, person } from "@/app/resources/content";
import styles from "./home.module.scss";

export async function generateMetadata() {
  const title = home.title;
  const description = home.description;
  const ogImage = `https://${baseURL}/og?title=${encodeURIComponent(title)}`;

  return {
    title,
    description,
    alternates: { canonical: `https://${baseURL}` },
    openGraph: {
      title,
      description,
      type: "website",
      url: `https://${baseURL}`,
      images: [{ url: ogImage, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
}

const d = (s: number) => ({ "--d": `${s}s` }) as React.CSSProperties;

export default function Home() {
  const projects = getProjects();
  const featured = projects.find((p) => p.slug === "checkmate-state") ?? projects[0];
  const rest = projects.filter((p) => p !== featured).slice(0, 6);
  const notes = getNotes();
  const [latest, ...more] = notes;

  return (
    <>
      <script
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: home.title,
            description: home.description,
            url: `https://${baseURL}`,
            image: `https://${baseURL}/og?title=${encodeURIComponent(home.title)}`,
            publisher: {
              "@type": "Person",
              name: person.name,
              image: { "@type": "ImageObject", url: `https://${baseURL}${person.avatar}` },
            },
          }),
        }}
      />

      {/* ═══ HERO ═══ */}
      <section className={styles.hero} data-tone="dark">
        <SlitPortrait src="/images/lost.webp" className={styles.portrait} alignX={0.86} scale={1.08} />
        <div className={`${styles.heroInner} e-wrap`}>
          <div className={`${styles.heroTop} e-ruler e-reveal`}>
            <span className="e-label">AI/ML engineer</span>
            <span className="e-label">Evals · RL tasks · Robotics</span>
          </div>

          <h1 className={`${styles.heroTitle} e-display`}>
            <span className="e-line e-reveal">I build AI systems</span>
            <span className="e-line e-in1 e-reveal" style={d(0.08)}>
              that hold up outside
            </span>
            <span className="e-line e-in2 e-reveal" style={d(0.16)}>
              the notebook<span className="e-dot" aria-hidden />
            </span>
          </h1>

          <div className={styles.heroFoot}>
            <a href="#what" className={`${styles.scroll} e-label`}>
              <i aria-hidden />
              Scroll
            </a>
            <p className={`${styles.heroLede} e-lede e-reveal`} style={d(0.3)}>
              {home.subline}
            </p>
          </div>
        </div>
      </section>

      {/* ═══ 01 WHAT I BUILD ═══ */}
      <section id="what" className="e-sec" data-tone="dark">
        <div className="e-wrap">
          <div className="e-ruler e-reveal">
            <span className="e-label">
              <b>01</b> / What I build
            </span>
            <span className="e-label">{home.focus.items.length} tracks</span>
          </div>
          <h2 className={`${styles.mixed} e-h2 e-reveal`}>
            <span className={styles.dim}>Systems that survive</span>
            <br />
            contact with real data<span className="e-dot" aria-hidden />
          </h2>
          <ol className={styles.tracks}>
            {home.focus.items.map((item, i) => (
              <li key={item.title} className="e-reveal" style={d(i * 0.06)}>
                <span className="e-label">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="e-h3">{item.title}</h3>
                <p className="e-body-text">{item.description}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ═══ 02 HARD TASKS ═══ */}
      <section className={`e-sec ${styles.calib}`} data-tone="dark">
        <div className={`${styles.calibGrid} e-wrap`}>
          <div className={styles.calibText}>
            <span className="e-label e-reveal">
              <b>02</b> / Hard tasks, on purpose
            </span>
            <h2 className="e-h2 e-reveal">
              <span className="e-line">A task the model</span>
              <span className="e-line e-in1">always solves</span>
              <span className="e-line">
                teaches it nothing<span className="e-dot" aria-hidden />
              </span>
            </h2>
            <p className="e-lede e-reveal">
              I write about <strong>how evaluation and RL tasks for frontier models get made</strong>. The craft is
              calibration: a useful task is one the model solves <strong>sometimes, but not often</strong>.
            </p>
            <dl className={`${styles.bands} e-reveal`}>
              <div>
                <dt className="e-label">0%</dt>
                <dd>No successes means no gradient. Usually the task, or its grader, is broken.</dd>
              </div>
              <div>
                <dt className="e-label">Sweet spot</dt>
                <dd>The model sometimes finds the path. Every success is a strong, rare signal.</dd>
              </div>
              <div>
                <dt className="e-label">100%</dt>
                <dd>Already learned. It burns compute and teaches nothing new.</dd>
              </div>
            </dl>
            <Link href="/blog/calibrating-task-difficulty-for-rl" className="e-link e-reveal">
              Why the band works <span className="e-arr">→</span>
            </Link>
          </div>
          <div className={`${styles.calibFig} e-reveal`} style={d(0.1)}>
            <SolveRateHistogram />
          </div>
        </div>
      </section>

      {/* ═══ TASK PIPELINE ═══ */}
      <section className={`e-sec ${styles.pipeSec}`} data-tone="dark">
        <div className="e-wrap">
          <div className="e-ruler">
            <span className="e-label">
              <b>02.1</b> / How a task gets made
            </span>
            <span className="e-label">Click a stage</span>
          </div>
          <h3 className={`${styles.pipeTitle} e-reveal`}>
            Five stages, one loop<span className="e-dot" aria-hidden />
          </h3>
          <div className="e-reveal" style={d(0.08)}>
            <TaskPipeline />
          </div>
        </div>
      </section>

      {/* ═══ FEATURED PROJECT ═══ */}
      {featured && (
        <section className="e-sec" data-tone="dark">
          <div className="e-wrap">
            <span className="e-label e-reveal">
              <b>Selected</b> / {featured.kind}
            </span>
            <div className={styles.featHead}>
              <h2 className={`${styles.featName} e-display e-reveal`}>
                {featured.name}
                <span className="e-dot" aria-hidden />
              </h2>
              <div className={`${styles.featSide} e-reveal`} style={d(0.1)}>
                {featured.tagline && <p className="e-lede">{featured.tagline}</p>}
                <p className="e-body-text">{featured.summary}</p>
                <Link href={featured.href} className="e-link">
                  View project <span className="e-arr">→</span>
                </Link>
              </div>
            </div>
            <Link href={featured.href} className={`${styles.featArt} e-reveal`} aria-label={`${featured.name}: view project`} data-cursor="View">
              <ProjectArt project={featured} sizes="(max-width: 760px) 100vw, 90vw" />
            </Link>
          </div>
        </section>
      )}

      {/* ═══ PROJECT INDEX ═══ */}
      <section className={`e-sec ${styles.tight}`} data-tone="dark">
        <div className="e-wrap">
          <div className="e-ruler">
            <span className="e-label">
              <b>03</b> / Projects
            </span>
            <span className="e-label">{projects.length} in all</span>
          </div>
          <ol className={styles.index} data-hb>
            {rest.map((p, i) => (
              <li key={p.slug} className="e-reveal" style={d(i * 0.04)} data-row>
                <Link href={p.href} data-cursor="View">
                  <span className="e-label">{String(i + 1).padStart(2, "0")}</span>
                  <span className={styles.indexName}>{p.name}</span>
                  <span className={styles.indexKind}>{p.kind}</span>
                  <span className={`${styles.indexYear} e-label`}>{p.wip ? "In progress" : p.year}</span>
                </Link>
              </li>
            ))}
          </ol>
          <div className={styles.more}>
            <Link href="/work" className="e-link">
              All projects <span className="e-arr">→</span>
            </Link>
          </div>
        </div>
      </section>

      {/* ═══ RECOGNITION ═══ */}
      <section className="e-sec" data-tone="dark">
        <div className="e-wrap">
          <span className="e-label e-reveal">Recognition</span>
          <p className={`${styles.recog} e-reveal`}>
            Winner of <b>HACKSTAR 2025</b>; a top-five college finalist at the <b>Smart India Hackathon</b>; <b>three
            full-stack products</b> shipped to production; and social media &amp; marketing lead for{" "}
            <b>GDG Chennai</b> across ten-plus events<span className="e-dot" aria-hidden />
          </p>
        </div>
      </section>

      {/* ═══ STATEMENT ═══ */}
      <section className={`e-sec ${styles.statementSec}`} data-tone="dark">
        <div className="e-wrap">
          <span className="e-label">How I work</span>
          <ScrollStatement
            className={styles.statement}
            text="Measure before you believe. Models get evals, not vibes. Services get load until they break, not one happy-path request."
          />
        </div>
      </section>

      {/* ═══ WRITING ═══ */}
      <section className="e-sec" data-tone="light">
        <div className="e-wrap">
          <div className={styles.writeHead}>
            <h2 className="e-display e-reveal">
              <span className="e-line">Notes from</span>
              <span className="e-line e-in1">
                the bench<span className="e-dot" aria-hidden />
              </span>
            </h2>
            <div className={`${styles.writeSide} e-reveal`} style={d(0.1)}>
              <p className="e-lede">Frontier training data, evals, RAG, agents, and the bugs that taught me something.</p>
              <span className="e-label">
                {notes.length} notes · newest {formatShort(latest.date)}
              </span>
            </div>
          </div>

          <Link href={latest.href} className={`${styles.latest} e-reveal`} data-cursor="Read">
            <span className="e-label">
              <b>{latest.n}</b> · Latest · {latest.tag}
            </span>
            <span className={styles.latestTitle}>{latest.title}</span>
            <span className={styles.latestSum}>{latest.summary}</span>
            <span className="e-label">
              {formatShort(latest.date)} · {latest.mins} min read
            </span>
          </Link>

          <ol className={styles.notes} data-hb>
            {more.slice(0, 5).map((n, i) => (
              <li key={n.slug} className="e-reveal" style={d(i * 0.04)} data-row>
                <Link href={n.href} data-cursor="Read">
                  <span className="e-label">{n.n}</span>
                  <span className={styles.noteMain}>
                    <span className={styles.noteTitle}>{n.title}</span>
                    <span className={styles.noteSum}>{n.summary}</span>
                  </span>
                  <span className={`${styles.noteTag} e-label`}>{n.tag}</span>
                  <span className={`${styles.noteDate} e-label`}>{formatShort(n.date)}</span>
                </Link>
              </li>
            ))}
          </ol>
          <div className={styles.more}>
            <Link href="/blog" className="e-link">
              All notes <span className="e-arr">→</span>
            </Link>
          </div>
        </div>
      </section>

      {/* ═══ ABOUT TEASER ═══ */}
      <section className={`e-sec ${styles.aboutSec}`} data-tone="light">
        <div className={`${styles.aboutGrid} e-wrap`}>
          <span className="e-label e-reveal">About</span>
          <h2 className="e-h2 e-reveal">
            <span className="e-line">The work starts</span>
            <span className="e-line e-in1">
              after the demo<span className="e-dot" aria-hidden />
            </span>
          </h2>
          <div className={`${styles.aboutText} e-reveal`} style={d(0.1)}>
            <p className="e-body-text">
              I&apos;m an AI/ML engineer who likes the part of the work that starts after the demo: the evaluation,
              the failure analysis, the pipeline that has to run again tomorrow.
            </p>
            <Link href="/about" className="e-link">
              About me <span className="e-arr">→</span>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
