import { baseURL } from "@/app/resources";
import { person, social } from "@/app/resources/content";
import { HelloForm } from "@/components/editorial/HelloForm";
import styles from "./contact.module.scss";

const title = "Contact";
const description = `Get in touch with ${person.name} about evals, RL environments, LLM systems, MLOps or robotics.`;

export const metadata = {
  title,
  description,
  alternates: { canonical: `https://${baseURL}/contact` },
  openGraph: {
    title,
    description,
    url: `https://${baseURL}/contact`,
    images: [{ url: `https://${baseURL}/og?title=${encodeURIComponent("Say hello")}`, alt: title }],
  },
};

export default function Contact() {
  const email = social.find((s) => s.icon === "email")?.link;
  const others = social.filter((s) => s.icon !== "email");

  return (
    <>
      <section className={`${styles.head} e-sec`} data-tone="dark">
        <div className={`${styles.headGrid} e-wrap`}>
          <div>
            <span className="e-label e-reveal">Contact</span>
            <h1 className={`${styles.title} e-display e-reveal`}>
              <span className="e-line">What are you</span>
              <span className="e-line e-in1">
                building<span className={`e-dot ${styles.q}`} aria-hidden />
              </span>
            </h1>
          </div>
          <p className={`${styles.lede} e-lede e-reveal`} style={{ "--d": "0.1s" } as React.CSSProperties}>
            Evals, RL environments, or an AI system that has to work on the first real user? I&apos;d like to hear about it.
          </p>
        </div>
      </section>

      <section className={`${styles.formSec} e-sec`} data-tone="dark">
        <div className={`${styles.grid} e-wrap`}>
          <div className={styles.side}>
            <span className="e-label">
              <b>01</b> / A note
            </span>
            <h2 className={styles.sideTitle}>Start wherever you like.</h2>
            <p className="e-body-text">A few lines are enough. I reply to every message myself.</p>
          </div>
          <HelloForm fallbackEmail={email} />
        </div>
      </section>

      <section className={`${styles.formSec} e-sec`} data-tone="dark">
        <div className={`${styles.grid} ${styles.other} e-wrap`}>
          <div className={styles.side}>
            <span className="e-label">
              <b>02</b> / Other ways in
            </span>
            <h2 className={styles.sideTitle}>Prefer your own inbox?</h2>
          </div>
          <div className={styles.direct}>
            {email && (
              <a href={email} className={styles.mail}>
                {email.replace("mailto:", "")} <span aria-hidden>↗</span>
              </a>
            )}
            <dl className={styles.facts}>
              <div>
                <dt className="e-label">Based in</dt>
                <dd>India (IST, UTC+5:30)</dd>
              </div>
              <div>
                <dt className="e-label">Languages</dt>
                <dd>{person.languages.join(", ")}</dd>
              </div>
              <div>
                <dt className="e-label">Elsewhere</dt>
                <dd className={styles.socials}>
                  {others.map((s) => (
                    <a key={s.name} href={s.link} target="_blank" rel="noreferrer">
                      {s.name} <span aria-hidden>↗</span>
                    </a>
                  ))}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>
    </>
  );
}
