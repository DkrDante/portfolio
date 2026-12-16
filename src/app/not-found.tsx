import Link from "next/link";
import { RequestedPath, TrailingSquare } from "@/components/notfound/NotFoundBits";
import styles from "./not-found.module.scss";

export const metadata = {
  title: "404: page not found",
  robots: { index: false },
};

const links = [
  { href: "/", label: "Home" },
  { href: "/work", label: "Projects" },
  { href: "/blog", label: "Writing" },
  { href: "/contact", label: "Contact" },
];

export default function NotFound() {
  return (
    <section className={styles.page} data-tone="dark">
      <div className={styles.photo} aria-hidden />
      <div className={styles.shade} aria-hidden />
      <div className={styles.grain} aria-hidden />
      <TrailingSquare className={styles.trail} />

      <div className={styles.inner}>
        <p className={`${styles.eyebrow} t-mono`}>
          <span>
            <span className={styles.code}>404</span> — page not found
          </span>
          <RequestedPath className={styles.path} />
        </p>

        <h1 className={styles.title}>
          <span>Nothing lives</span>
          <span className={styles.indent}>
            at this path
            <span className={styles.cursor} aria-hidden />
          </span>
        </h1>

        <p className={styles.lede}>
          The link is broken, or the page moved somewhere else. No stack trace, no retry. Just a dead
          end, and a few better places to be.
        </p>

        <nav className={styles.links} aria-label="Where to next">
          {links.map((l, i) => (
            <Link key={l.href} href={l.href} className={i === 0 ? styles.first : undefined}>
              {l.label}
              <span aria-hidden>→</span>
            </Link>
          ))}
        </nav>
      </div>
    </section>
  );
}
