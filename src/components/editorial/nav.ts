export const NAV = [
  { href: "/work", label: "Projects", match: (p: string) => p.startsWith("/work") },
  { href: "/blog", label: "Writing", match: (p: string) => p.startsWith("/blog") },
  { href: "/about", label: "About", match: (p: string) => p === "/about" },
  { href: "/contact", label: "Contact", match: (p: string) => p === "/contact" },
];

export type Featured = { title: string; href: string; blurb: string; image?: string };
