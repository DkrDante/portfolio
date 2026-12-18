import Link from "next/link";
import { person, social } from "@/app/resources/content";
import { NAV } from "@/components/editorial/nav";
import styles from "./Footer.module.scss";

export const Footer = () => {
  const year = new Date().getFullYear();
  const first = person.firstName.toLowerCase();
  // "yash / vardhan": the short name, then the rest
  const cut = 4;

  return (
    <footer className={styles.foot} data-tone="dark">
      <div className={`${styles.hello} e-wrap`}>
        <span className={styles.helloQ}>Building something that has to work?</span>
        <span className={styles.helloLine} aria-hidden>
          <i />
        </span>
        <Link href="/contact" className={styles.helloLink}>
          Say hello <span aria-hidden>↗</span>
        </Link>
      </div>

      <div className="e-wrap">
        <Link href="/" className={styles.wm} aria-label={`${person.name}, home`} data-glitch>
          <span>{first.slice(0, cut)}</span>
          <span className={styles.slash}>/</span>
          <span>{first.slice(cut)}</span>
        </Link>
      </div>

      <div className={`${styles.bottom} e-wrap`}>
        <span>
          © {year} {person.name}
        </span>
        <nav className={styles.links} aria-label="Elsewhere">
          {social.map((s) => (
            <a
              key={s.name}
              href={s.link}
              target={s.link.startsWith("http") ? "_blank" : undefined}
              rel="noreferrer"
            >
              {s.name} <span aria-hidden>↗</span>
            </a>
          ))}
        </nav>
        <nav className={styles.links} aria-label="Pages">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href}>
              {n.label}
            </Link>
          ))}
          <Link href="/colophon">Colophon</Link>
          <a href="/blog/rss.xml">RSS</a>
        </nav>
      </div>
    </footer>
  );
};
