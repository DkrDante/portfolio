import { getPosts } from "@/app/utils/utils";
import type { Featured } from "./nav";

const WIP = /\s*\(in progress\)\s*$/i;

/** Short labels for the project index, from each project's own summary. */
const KIND: Record<string, string> = {
  "abstain-eval-harness": "Evals · RAG",
  aircanvas: "Computer vision · HCI",
  "brd-playwright-test-generator": "Test automation · LLM",
  "checkmate-state": "EEG · ML research",
  empleadora: "Full-stack · Web3",
  "flappy-bird-neat": "Neuroevolution · Games",
  "gauntlet-grader-red-team": "Evals · Red-teaming",
  hush: "Computer vision · Accessibility",
  "inference-gateway": "LLM infrastructure",
  jamwave: "Real-time systems",
  mario: "Reinforcement learning",
  "quantum-vae-neuroimaging": "Quantum ML · fMRI",
  wizard: "Gesture recognition · Games",
};

export type Project = {
  slug: string;
  href: string;
  title: string;
  /** the part of the title before a dash or colon, for tight layouts */
  name: string;
  /** the rest of the title, if any */
  tagline: string;
  summary: string;
  image?: string;
  year: string;
  date: string;
  wip: boolean;
  kind: string;
  link: string;
  glance: { value: string; label: string }[];
  content: string;
};

function splitTitle(title: string) {
  const m = title.match(/^(.+?)\s*(?:[:–—]|\s-\s)\s*(.+)$/);
  return m ? { name: m[1], tagline: m[2] } : { name: title, tagline: "" };
}

export function getProjects(): Project[] {
  return getPosts(["src", "app", "work", "projects"])
    .map((p) => {
      const wip = WIP.test(p.metadata.title);
      const title = p.metadata.title.replace(WIP, "");
      const { name, tagline } = splitTitle(title);
      return {
        slug: p.slug,
        href: `/work/${p.slug}`,
        title,
        name,
        tagline,
        summary: p.metadata.summary.replace(/^In progress:\s*/i, ""),
        image: p.metadata.images?.[0],
        year: p.metadata.publishedAt.slice(0, 4),
        date: p.metadata.publishedAt,
        wip,
        kind: KIND[p.slug] ?? "Project",
        link: p.metadata.link || "",
        glance: p.metadata.glance ?? [],
        content: p.content,
      };
    })
    .sort((a, b) => Number(a.wip) - Number(b.wip) || b.date.localeCompare(a.date));
}

export type Post = {
  slug: string;
  href: string;
  title: string;
  summary: string;
  tag: string;
  date: string;
  /** N.001 is the oldest post */
  n: string;
  mins: number;
  content: string;
};

export function readMins(content: string) {
  return Math.max(1, Math.round(content.split(/\s+/).length / 220));
}

export function getNotes(): Post[] {
  const all = getPosts(["src", "app", "blog", "posts"]).sort((a, b) =>
    a.metadata.publishedAt.localeCompare(b.metadata.publishedAt) || a.slug.localeCompare(b.slug),
  );
  return all
    .map((p, i) => ({
      slug: p.slug,
      href: `/blog/${p.slug}`,
      title: p.metadata.title,
      summary: p.metadata.summary,
      tag: (typeof p.metadata.tag === "string" ? p.metadata.tag : "") || "Notes",
      date: p.metadata.publishedAt,
      n: `N.${String(i + 1).padStart(3, "0")}`,
      mins: readMins(p.content),
      content: p.content,
    }))
    .reverse();
}

export function featuredProject(): Featured | undefined {
  const p = getProjects().find((x) => x.slug === "checkmate-state") ?? getProjects()[0];
  if (!p) return undefined;
  return { title: p.name, href: p.href, blurb: p.tagline || p.kind, image: p.image };
}

export function formatShort(date: string) {
  const d = new Date(date);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

/** Same rules as the MDX heading ids (src/components/mdx.tsx). */
export function slugify(str: string) {
  return str
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/&/g, "-and-")
    .replace(/[^\w\-]+/g, "")
    .replace(/\-\-+/g, "-");
}

/** The ## headings of an MDX body, outside code fences. */
export function headings(content: string) {
  const out: { id: string; text: string }[] = [];
  let fence = false;
  for (const line of content.split("\n")) {
    if (/^\s*(```|~~~)/.test(line)) fence = !fence;
    if (fence) continue;
    const m = line.match(/^##\s+(.+?)\s*#*\s*$/);
    if (m && !/[`*_[]/.test(m[1])) out.push({ id: slugify(m[1]), text: m[1] });
  }
  return out;
}
