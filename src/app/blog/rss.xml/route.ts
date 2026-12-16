import { getPosts } from "@/app/utils/utils";
import { baseURL } from "@/app/resources";
import { blog, person } from "@/app/resources/content";

export const dynamic = "force-static";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function GET() {
  const site = `https://${baseURL}`;
  const posts = getPosts(["src", "app", "blog", "posts"]).sort(
    (a, b) => new Date(b.metadata.publishedAt).getTime() - new Date(a.metadata.publishedAt).getTime(),
  );

  const items = posts
    .map((p) => {
      const url = `${site}/blog/${p.slug}`;
      return `    <item>
      <title>${esc(p.metadata.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <pubDate>${new Date(p.metadata.publishedAt).toUTCString()}</pubDate>
      ${p.metadata.tag ? `<category>${esc(p.metadata.tag)}</category>` : ""}
      <description>${esc(p.metadata.summary || "")}</description>
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${esc(`${blog.title} · ${person.name}`)}</title>
    <link>${site}/blog</link>
    <description>${esc(blog.description)}</description>
    <language>en</language>
    <atom:link href="${site}/blog/rss.xml" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}
