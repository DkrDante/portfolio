import { notFound } from "next/navigation";
import { CustomMDX } from "@/components/mdx";
import { SvgTextFloor } from "@/components/blog/viz/SvgTextFloor";
import { getPosts } from "@/app/utils/utils";
import Link from "next/link";
import { getNotes, headings, formatShort } from "@/components/editorial/data";
import { Toc } from "@/components/editorial/Toc";
import { ReadingProgress } from "@/components/editorial/ReadingProgress";
import { baseURL } from "@/app/resources";
import { person } from "@/app/resources/content";
import ScrollToHash from "@/components/ScrollToHash";
import styles from "../blog.module.scss";

interface BlogParams {
  params: {
    slug: string;
  };
}

// only the posts that exist; anything else is a real 404
export const dynamicParams = false;

export async function generateStaticParams(): Promise<{ slug: string }[]> {
  const posts = getPosts(["src", "app", "blog", "posts"]);
  return posts.map((post) => ({
    slug: post.slug,
  }));
}

export function generateMetadata({ params: { slug } }: BlogParams) {
  let post = getPosts(["src", "app", "blog", "posts"]).find((post) => post.slug === slug);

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
    alternates: {
      canonical: `https://${baseURL}/blog/${post.slug}`,
      types: { "application/rss+xml": "/blog/rss.xml" },
    },
    openGraph: {
      title,
      description,
      type: "article",
      publishedTime,
      url: `https://${baseURL}/blog/${post.slug}`,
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

export default function Blog({ params }: BlogParams) {
  const notes = getNotes();
  const i = notes.findIndex((n) => n.slug === params.slug);
  if (i < 0) notFound();
  const post = notes[i];
  const newer = notes[i - 1];
  const older = notes[i + 1];
  const toc = headings(post.content);

  return (
    <>
      <script
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BlogPosting",
            headline: post.title,
            datePublished: post.date,
            dateModified: post.date,
            description: post.summary,
            image: `https://${baseURL}/og?title=${encodeURIComponent(post.title)}`,
            url: `https://${baseURL}${post.href}`,
            author: { "@type": "Person", name: person.name },
          }),
        }}
      />

      <section className={`${styles.postHead} e-sec`} data-tone="light">
        <div className={`${styles.postHeadGrid} e-wrap`}>
          <div className={styles.postHeadMain}>
            <Link href="/blog" className={`${styles.back} e-label`}>
              <span aria-hidden>←</span> All notes
            </Link>
            <span className="e-label e-reveal">
              <b>Writing</b> / {post.tag} · {post.n}
            </span>
            <h1 className={`${styles.postTitle} e-reveal`}>{post.title}</h1>
            <p className={`${styles.postSum} e-lede e-reveal`}>{post.summary}</p>
          </div>
          <dl className={`${styles.meta} e-reveal`} style={{ "--d": "0.1s" } as React.CSSProperties}>
            <div>
              <dt className="e-label">Published</dt>
              <dd>
                <time dateTime={post.date}>{formatShort(post.date)}</time>
              </dd>
            </div>
            <div>
              <dt className="e-label">Reading time</dt>
              <dd>{post.mins} min read</dd>
            </div>
            <div>
              <dt className="e-label">Topic</dt>
              <dd>
                <Link href="/blog">{post.tag}</Link>
              </dd>
            </div>
            <div>
              <dt className="e-label">Author</dt>
              <dd>
                <Link href="/about">{person.name}</Link>
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <section className={`${styles.postBody} e-sec`} data-tone="light">
        <div className={`${styles.postGrid} e-wrap`}>
          <aside className={styles.side}>
            <Toc items={toc} label="On this note" />
          </aside>
          <article className="e-prose">
            <CustomMDX source={post.content} />
            <SvgTextFloor />
          </article>
        </div>
      </section>

      <nav className={`${styles.pager} e-sec`} data-tone="light" aria-label="More notes">
        <div className={`${styles.pagerGrid} e-wrap`}>
          {older ? (
            <Link href={older.href} className={styles.pagerLink} data-cursor="Previous">
              <span className="e-label">← Previous · {older.n}</span>
              <span className={styles.pagerTitle}>{older.title}</span>
            </Link>
          ) : (
            <span />
          )}
          {newer && (
            <Link href={newer.href} className={`${styles.pagerLink} ${styles.pagerNext}`} data-cursor="Next">
              <span className="e-label">Next · {newer.n} →</span>
              <span className={styles.pagerTitle}>{newer.title}</span>
            </Link>
          )}
        </div>
      </nav>
      <ScrollToHash />
      <ReadingProgress />
    </>
  );
}
