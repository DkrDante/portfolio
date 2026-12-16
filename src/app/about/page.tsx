import Link from "next/link";
import { baseURL } from "@/app/resources";
import { person, about, social, home } from "@/app/resources/content";
import { SlitPortrait } from "@/components/editorial/SlitPortrait";
import styles from "@/components/about/about.module.scss";

export async function generateMetadata() {
  const title = about.title;
  const description = about.description;
  const ogImage = `https://${baseURL}/og?title=${encodeURIComponent(title)}`;

  return {
    title,
    description,
    alternates: { canonical: `https://${baseURL}/about` },
    openGraph: {
      title,
      description,
      type: "website",
      url: `https://${baseURL}/about`,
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

export default function About() {
  const exp = about.work.experiences;

  return (
    <>
      <script
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Person",
            name: person.name,
            jobTitle: person.role,
            description: about.description,
            url: `https://${baseURL}/about`,
            image: `https://${baseURL}${person.avatar}`,
            sameAs: social.filter((s) => s.link && !s.link.startsWith("mailto:")).map((s) => s.link),
            worksFor: { "@type": "Organization", name: exp[0]?.company || "" },
            alumniOf: { "@type": "CollegeOrUniversity", name: about.studies.institutions[0]?.name },
          }),
        }}
      />

      {/* ═══ HERO ═══ */}
      <section className={styles.hero} data-tone="dark">
        <SlitPortrait src="/images/lost.webp" className={styles.portrait} alignX={0.72} scale={1.1} />
        <div className={`${styles.heroInner} e-wrap`}>
          <div className="e-ruler e-reveal">
            <span className="e-label">About</span>
            <span className="e-label">Fig. 1, the avatar. Not a photo.</span>
          </div>
          <h1 className={`${styles.heroTitle} e-display`}>
            <span className="e-line e-reveal">Measure</span>
            <span className="e-line e-in1 e-reveal" style={{ "--d": "0.08s" } as React.CSSProperties}>
              before you
            </span>
            <span className="e-line e-in2 e-reveal" style={{ "--d": "0.16s" } as React.CSSProperties}>
              believe<span className="e-dot" aria-hidden />
            </span>
          </h1>
          <div className={styles.heroFoot}>
            <p className="e-lede e-reveal" style={{ "--d": "0.26s" } as React.CSSProperties}>
              {person.name}. {person.role}.
            </p>
            <span className="e-label">
              India · {person.languages.join(" / ")}
            </span>
          </div>
        </div>
      </section>

      {/* ═══ INTRO ═══ */}
      {about.intro.display && (
        <section className="e-sec" data-tone="light">
          <div className={`${styles.introGrid} e-wrap`}>
            <span className="e-label e-reveal">{about.intro.title}</span>
            <div className={`${styles.intro} e-reveal`}>{about.intro.description}</div>
          </div>
        </section>
      )}

      {/* ═══ EXPERIENCE ═══ */}
      {about.work.display && (
        <section className={`${styles.expSec} e-sec`} data-tone="light" id="experience">
          <div className="e-wrap">
            <div className="e-ruler">
              <span className="e-label">
                <b>01</b> / {about.work.title}
              </span>
              <span className="e-label">{exp.length} roles</span>
            </div>
            <ol className={styles.timeline}>
              {exp.map((e, i) => (
                <li key={`${e.company}-${i}`} className="e-reveal">
                  <span className={`${styles.when} e-label`}>{e.timeframe.replace(" - ", " – ")}</span>
                  <h3 className={styles.role}>{e.role.split(",")[0]}</h3>
                  <div className={styles.where}>
                    <p className={styles.company}>
                      <b>{e.company}</b>
                      {e.role.includes(",") && <span> · {e.role.split(",").slice(1).join(",").trim()}</span>}
                    </p>
                    {e.achievements.length > 0 && (
                      <ul>
                        {e.achievements.map((a: JSX.Element, j: number) => (
                          <li key={j}>{a}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      {/* ═══ EDUCATION + RECOGNITION ═══ */}
      <section className="e-sec" data-tone="dark">
        <div className={`${styles.split} e-wrap`}>
          {about.studies.display && (
            <div>
              <div className="e-ruler">
                <span className="e-label">
                  <b>02</b> / {about.studies.title}
                </span>
              </div>
              {about.studies.institutions.map((inst) => (
                <div key={inst.name} className={`${styles.item} e-reveal`}>
                  <h3 className="e-h3">{inst.name}</h3>
                  <p className="e-body-text">{inst.description}</p>
                </div>
              ))}
            </div>
          )}
          {about.awards.display && (
            <div>
              <div className="e-ruler">
                <span className="e-label">
                  <b>03</b> / {about.awards.title}
                </span>
              </div>
              {about.awards.items.map((a) => (
                <div key={a.title} className={`${styles.item} e-reveal`}>
                  <h3 className={styles.awardTitle}>{a.title}</h3>
                  <p className="e-body-text">{a.description}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ═══ THE SHORT VERSION ═══ */}
      {about.technical.display && (
        <section className={`${styles.short} e-sec`} data-tone="dark" id="skills">
          <div className={`${styles.shortGrid} e-wrap`}>
            <div className={styles.shortHead}>
              <span className="e-label">
                <b>04</b> / For the record
              </span>
              <h2 className="e-h2 e-reveal">
                The short
                <br />
                version<span className="e-dot" aria-hidden />
              </h2>
              <p className="e-body-text">What I use at work and across the projects on this site.</p>
            </div>
            <div>
              <dl className={styles.tools}>
                {home.stack.groups.map((g) => (
                  <div key={g.label} className="e-reveal">
                    <dt className="e-label">{g.label}</dt>
                    <dd>{g.items.join(" · ")}</dd>
                  </div>
                ))}
              </dl>
              <ol className={styles.skills}>
                {about.technical.skills.map((sk, i) => (
                  <li key={sk.title} className="e-reveal">
                    <span className="e-label">{String.fromCharCode(65 + i)}</span>
                    <h3>{sk.title}</h3>
                    <p>{sk.description}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>
      )}

      {/* ═══ WHERE NEXT ═══ */}
      <section className={`${styles.next} e-sec`} data-tone="dark">
        <div className={`${styles.nextGrid} e-wrap`}>
          <p className="e-h2">
            <span className="e-line">See what I</span>
            <span className="e-line e-in1">
              actually built<span className="e-dot" aria-hidden />
            </span>
          </p>
          <nav className={styles.nextLinks} aria-label="Where next">
            <Link href="/work" className="e-link">
              Projects <span className="e-arr">→</span>
            </Link>
            <Link href="/blog" className="e-link">
              Writing <span className="e-arr">→</span>
            </Link>
            <Link href="/contact" className="e-link">
              Contact <span className="e-arr">→</span>
            </Link>
          </nav>
        </div>
      </section>
    </>
  );
}
