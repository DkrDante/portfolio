"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import styles from "@/components/Header.module.scss";
import { person, social } from "@/app/resources/content";
import { NAV, type Featured } from "@/components/editorial/nav";
import { SoundToggle } from "@/components/editorial/SoundToggle";

function Clock({ timeZone }: { timeZone: string }) {
  const [t, setT] = useState("");
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hour12: false });
    const tick = () => setT(fmt.format(new Date()));
    tick();
    const id = setInterval(tick, 10_000);
    return () => clearInterval(id);
  }, [timeZone]);
  // same width as a real time, so nothing shifts when the clock starts
  return <>{t || "--:--"}</>;
}

/** Kept for any old import of the default export. */
export default function TimeDisplay({ timeZone }: { timeZone: string }) {
  return <Clock timeZone={timeZone} />;
}

const PREVIEW: Record<string, string> = {
  "/work": "/images/projects/project-01/eegchess.webp",
  "/about": "/images/lost.webp",
};

export function Header({ featured }: { featured?: Featured }) {
  const pathname = usePathname() ?? "";
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState<string | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const firstLink = useRef<HTMLAnchorElement>(null);

  // close on navigation
  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = setTimeout(() => firstLink.current?.focus(), 60);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      clearTimeout(t);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const preview = (hover && PREVIEW[hover]) || featured?.image || "/images/lost.webp";
  const email = social.find((s) => s.icon === "email")?.link;

  return (
    <>
      <header className={`${styles.bar} ${open ? styles.barOpen : ""}`}>
        <Link href="/" className={styles.wm} aria-label={`${person.name}, home`} data-glitch>
          <span className={styles.tilde}>~/</span>
          {person.firstName.toLowerCase()}
        </Link>

        <nav className={styles.inline} aria-label="Primary">
          {NAV.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={l.match(pathname) ? "page" : undefined}
              className={l.match(pathname) ? styles.on : undefined}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className={styles.right}>
          <SoundToggle className={styles.sound} />
          <span className={styles.clock} title="Local time, India">
            <Clock timeZone={person.location} /> IST
          </span>
          <button
            ref={button}
            type="button"
            className={styles.menuBtn}
            aria-expanded={open}
            aria-controls="site-menu"
            onClick={() => setOpen((o) => !o)}
          >
            <span>{open ? "Close" : "Menu"}</span>
            <span className={`${styles.burger} ${open ? styles.burgerX : ""}`} aria-hidden>
              <i />
              <i />
            </span>
          </button>
        </div>
      </header>

      <div
        id="site-menu"
        className={`${styles.menu} ${open ? styles.menuOpen : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Site menu"
        aria-hidden={!open}
        // keep it out of the tab order while closed
        {...(!open ? { inert: "" as unknown as boolean } : {})}
      >
        <div className={styles.menuGrid}>
          <ol className={styles.menuList}>
            {NAV.map((l, i) => (
              <li key={l.href} style={{ "--i": i } as React.CSSProperties}>
                <Link
                  ref={i === 0 ? firstLink : undefined}
                  href={l.href}
                  onMouseEnter={() => setHover(l.href)}
                  onFocus={() => setHover(l.href)}
                  onClick={() => setOpen(false)}
                  aria-current={l.match(pathname) ? "page" : undefined}
                >
                  <span className={styles.menuN}>{String(i + 1).padStart(2, "0")}</span>
                  <span className={styles.menuLabel} data-glitch>
                    {l.label}
                  </span>
                </Link>
              </li>
            ))}
          </ol>

          <div className={styles.preview} aria-hidden>
            {hover === "/blog" || hover === "/contact" ? (
              <div className={styles.previewText}>
                {hover === "/blog" ? (
                  <>
                    <span className={styles.previewLabel}>Notes from the bench</span>
                    <span>Evals, RL tasks, RAG, agents and the bugs that taught me something.</span>
                  </>
                ) : (
                  <>
                    <span className={styles.previewLabel}>Say hello</span>
                    <span>{email?.replace("mailto:", "")}</span>
                  </>
                )}
              </div>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={preview} src={preview} alt="" className={styles.previewImg} />
            )}
          </div>
        </div>

        <div className={styles.menuFoot}>
          {featured && (
            <p className={styles.featured}>
              <span className={styles.menuN}>Featured</span>
              <Link href={featured.href} onClick={() => setOpen(false)}>
                {featured.title} <span aria-hidden>→</span>
              </Link>
              <span className={styles.featuredBlurb}>{featured.blurb}</span>
            </p>
          )}
          <nav className={styles.socials} aria-label="Elsewhere">
            {social
              .filter((s) => s.icon !== "email")
              .map((s) => (
                <a key={s.name} href={s.link} target="_blank" rel="noreferrer">
                  {s.name} <span aria-hidden>↗</span>
                </a>
              ))}
          </nav>
        </div>
      </div>
    </>
  );
}
