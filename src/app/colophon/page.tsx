import Link from "next/link";
import { baseURL } from "@/app/resources";
import { person } from "@/app/resources/content";
import { ColophonControls } from "@/components/editorial/ColophonControls";
import styles from "./colophon.module.scss";

const title = "Colophon";
const description = `How ${person.name}'s site is put together: type, colour, grid, motion, sound and build.`;

export const metadata = {
  title,
  description,
  alternates: { canonical: `https://${baseURL}/colophon` },
  openGraph: {
    title,
    description,
    url: `https://${baseURL}/colophon`,
    images: [{ url: `https://${baseURL}/og?title=${encodeURIComponent(title)}`, alt: title }],
  },
};

const COLOURS = [
  { name: "Night", hex: "#12100d", role: "Dark sections", on: "#f3ead8", ratio: "15.9:1 with bone" },
  { name: "Bone", hex: "#f3ead8", role: "Text on night", on: "#12100d", ratio: "15.9:1 on night" },
  { name: "Paper", hex: "#ede7dc", role: "Light sections", on: "#1b1610", ratio: "14.6:1 with ink" },
  { name: "Ink", hex: "#1b1610", role: "Text on paper", on: "#ede7dc", ratio: "14.6:1 on paper" },
  { name: "Amber", hex: "#ffb000", role: "Accent, cursor, full stops", on: "#12100d", ratio: "10.4:1 on night" },
  { name: "Amber ink", hex: "#8f5200", role: "Accent text on paper", on: "#ede7dc", ratio: "5.1:1 on paper" },
];

const MOTION = [
  ["Page change", "Six strips cover the page, the route changes underneath, then they lift one by one."],
  ["Hover bar", "One bar per list glides to the row under the pointer and flips its tone."],
  ["Cursor", "An amber square trails the pointer and opens into a label on links that have one."],
  ["Glitch", "Names and titles tear into sliding scanlines for a few frames on hover."],
  ["Portrait", "The avatar is drawn in drifting slits on a 2D canvas; it pauses off-screen."],
  ["Reveal", "Text rises into place once, as it enters the screen."],
];

const BUILD = [
  ["Framework", "Next.js 14 App Router, React 18, static pages wherever possible"],
  ["Writing", "MDX through next-mdx-remote, with GitHub tables and KaTeX maths"],
  ["Styles", "SCSS modules over a small set of global tokens; no CSS framework"],
  ["Type", "Self-hosted through next/font: no requests to a font CDN"],
  ["Sound", "Synthesised in the browser with Web Audio: no audio files"],
  ["Hosting", "Vercel, with Vercel Analytics for page counts"],
  ["Contact", "A Next.js API route that sends through Resend, with a honeypot and rate limit"],
];

const CARE = [
  ["Reduced motion", "Turn it on in your system and the transitions, glitch, reveals and portrait animation all stop."],
  ["Keyboard", "A skip link, a menu that takes focus and closes on Escape, visible focus everywhere."],
  ["Nothing required", "The cursor, sound and animation are extras. Every page reads and works without them."],
  ["Contrast", "Every text colour passes WCAG AA on the background it sits on."],
];

export default function Colophon() {
  return (
    <>
      <section className={`${styles.head} e-sec`} data-tone="dark">
        <div className={`${styles.headGrid} e-wrap`}>
          <div>
            <span className="e-label e-reveal">Colophon</span>
            <h1 className={`${styles.title} e-display e-reveal`}>
              <span className="e-line">How this site</span>
              <span className="e-line e-in1">
                is put together<span className="e-dot" aria-hidden />
              </span>
            </h1>
          </div>
          <p className={`${styles.lede} e-lede e-reveal`}>
            Type, colour, grid, motion, sound and build. Everything below is what the code actually does.
          </p>
        </div>
      </section>

      {/* 01 TYPE */}
      <section className="e-sec" data-tone="light">
        <div className="e-wrap">
          <div className="e-ruler">
            <span className="e-label">
              <b>01</b> / Type
            </span>
            <span className="e-label">Two families</span>
          </div>
          <div className={styles.type}>
            <div className={`${styles.spec} e-reveal`}>
              <span className="e-label">Manrope · 300–600 · display and text</span>
              <p className={styles.specBig}>Aa</p>
              <p className={styles.specLine}>Measure before you believe.</p>
              <p className={styles.specSmall}>
                Headlines run at 500 with tight tracking (−0.05em) and line height under 1. Body text sits at 17–19px with
                generous leading.
              </p>
            </div>
            <div className={`${styles.spec} e-reveal`} style={{ "--d": "0.08s" } as React.CSSProperties}>
              <span className="e-label">IBM Plex Mono · 400–500 · labels and data</span>
              <p className={`${styles.specBig} ${styles.mono}`}>01</p>
              <p className={`${styles.specLine} ${styles.mono}`}>N.036 / FRONTIER AI</p>
              <p className={styles.specSmall}>
                Small uppercase labels on hairline rules carry numbering, dates and metadata, so the headlines can stay
                quiet.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 02 COLOUR */}
      <section className="e-sec" data-tone="light">
        <div className="e-wrap">
          <div className="e-ruler">
            <span className="e-label">
              <b>02</b> / Colour
            </span>
            <span className="e-label">Two tones, one accent</span>
          </div>
          <ul className={styles.swatches}>
            {COLOURS.map((c, i) => (
              <li key={c.hex} className="e-reveal" style={{ "--d": `${i * 0.05}s` } as React.CSSProperties}>
                <span className={styles.chip} style={{ background: c.hex, color: c.on }}>
                  Aa
                </span>
                <span className={styles.swName}>{c.name}</span>
                <span className="e-label">{c.hex}</span>
                <span className={styles.swRole}>{c.role}</span>
                <span className="e-label">{c.ratio}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 03 GRID */}
      <section className="e-sec" data-tone="dark">
        <div className={`${styles.split} e-wrap`}>
          <div>
            <span className="e-label">
              <b>03</b> / Grid
            </span>
            <h2 className={`${styles.h2} e-reveal`}>
              Twelve columns<span className="e-dot" aria-hidden />
            </h2>
          </div>
          <div className={styles.body}>
            <p className="e-body-text">
              Content sits on twelve columns inside a fluid margin that grows from 20px on a phone to 48px on a wide
              screen, with a maximum width of 1640px. Dark and paper sections alternate to pace a page; hairlines and
              numbering do the work borders and boxes usually do.
            </p>
            <ColophonControls kind="grid" />
          </div>
        </div>
      </section>

      {/* 04 MOTION + SOUND */}
      <section className="e-sec" data-tone="dark">
        <div className={`${styles.split} e-wrap`}>
          <div>
            <span className="e-label">
              <b>04</b> / Motion and sound
            </span>
            <h2 className={`${styles.h2} e-reveal`} data-glitch>
              Small, fast, optional<span className="e-dot" aria-hidden />
            </h2>
            <p className={`${styles.hint} e-label`}>Hover the heading above</p>
          </div>
          <div className={styles.body}>
            <dl className={styles.rows}>
              {MOTION.map(([k, v]) => (
                <div key={k}>
                  <dt className="e-label">{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
              <div>
                <dt className="e-label">Sound</dt>
                <dd>
                  Off until you turn it on. A tick on hover, a click on press, a soft sweep on page change, all generated
                  as you go.
                </dd>
              </div>
            </dl>
            <ColophonControls kind="sound" />
          </div>
        </div>
      </section>

      {/* 05 BUILD */}
      <section className="e-sec" data-tone="light">
        <div className={`${styles.split} e-wrap`}>
          <div>
            <span className="e-label">
              <b>05</b> / Build
            </span>
            <h2 className={`${styles.h2} e-reveal`}>
              Plain parts<span className="e-dot" aria-hidden />
            </h2>
          </div>
          <dl className={styles.rows}>
            {BUILD.map(([k, v]) => (
              <div key={k}>
                <dt className="e-label">{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* 06 CARE */}
      <section className="e-sec" data-tone="light">
        <div className={`${styles.split} e-wrap`}>
          <div>
            <span className="e-label">
              <b>06</b> / Care
            </span>
            <h2 className={`${styles.h2} e-reveal`}>
              Works without the extras<span className="e-dot" aria-hidden />
            </h2>
          </div>
          <div className={styles.body}>
            <dl className={styles.rows}>
              {CARE.map(([k, v]) => (
                <div key={k}>
                  <dt className="e-label">{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            <Link href="/contact" className="e-link">
              Found something broken? Tell me <span className="e-arr">→</span>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
