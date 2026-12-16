import { baseURL } from "@/app/resources";
import { person, work } from "@/app/resources/content";
import { getProjects } from "@/components/editorial/data";
import { ProjectArt } from "@/components/editorial/ProjectArt";
import { WorkViews } from "@/components/editorial/WorkViews";
import styles from "./work.module.scss";

export async function generateMetadata() {
  const title = work.title;
  const description = work.description;
  const ogImage = `https://${baseURL}/og?title=${encodeURIComponent(title)}`;

  return {
    title,
    description,
    alternates: { canonical: `https://${baseURL}/work` },
    openGraph: {
      title,
      description,
      type: "website",
      url: `https://${baseURL}/work`,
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

export default function Work() {
  const projects = getProjects();
  const items = projects.map((p, i) => ({
    slug: p.slug,
    href: p.href,
    name: p.name,
    tagline: p.tagline,
    summary: p.summary,
    kind: p.kind,
    year: p.year,
    wip: p.wip,
    image: p.image,
    art: <ProjectArt project={p} index={i} priority={i < 1} sizes="(max-width: 900px) 100vw, 60vw" />,
  }));

  return (
    <>
      <script
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            headline: work.title,
            description: work.description,
            url: `https://${baseURL}/work`,
            image: `https://${baseURL}/og?title=Projects`,
            author: { "@type": "Person", name: person.name },
            hasPart: projects.map((p) => ({
              "@type": "CreativeWork",
              headline: p.title,
              description: p.summary,
              url: `https://${baseURL}${p.href}`,
              image: p.image ? `https://${baseURL}${p.image}` : undefined,
            })),
          }),
        }}
      />
      <section className={`${styles.head} e-sec`} data-tone="dark">
        <div className={`${styles.headGrid} e-wrap`}>
          <h1 className="e-display e-reveal">
            Projects<span className="e-dot" aria-hidden />
          </h1>
          <div className={`${styles.intro} e-reveal`} style={{ "--d": "0.1s" } as React.CSSProperties}>
            <p className="e-lede">
              LLM systems, evals, ML research, test automation and full-stack products.
            </p>
            <p className="e-body-text">
              Some are research, some shipped to real users, a few are still being built. Each one has a write-up:
              what it does, how it works, and what I measured.
            </p>
          </div>
        </div>
      </section>
      <section className={`${styles.list} e-sec`} data-tone="dark">
        <div className="e-wrap">
          <WorkViews items={items} />
        </div>
      </section>
    </>
  );
}
