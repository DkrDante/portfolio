# Editorial redesign plan (branch `redesign/editorial`)

The look is inspired by sandrabamboo.com: the structure and typography, not her copy, colours or images. The site keeps its own identity: warm night `#12100d`, cream paper, amber `#ffb000` accent, the silhouette avatar, and existing copy from `content.js`.

## Design language
- Sections alternate dark (night) and light (paper `#ece8df`, ink text) as you scroll. The header uses `mix-blend-mode: difference` so it reads on both.
- Display type: Manrope 500, very large (`clamp` up to about 130px), letter-spacing about -0.055em, headlines staggered across indented lines, ending in an amber square instead of a full stop.
- Labels: IBM Plex Mono, about 11–12px, uppercase, tracked, set on 1px hairlines.
- Subtle film grain over the whole site, generous whitespace, no rounded cards.
- Index rows: number · big title · small category · year, with hairline dividers.

## Global
- `layout.tsx`: drop the padded wrapper. Pages render full-bleed `<section data-tone>` blocks. Add Manrope with next/font.
- Header: wordmark on the left. On the right, IST time, then a "Menu" button that opens a full-screen overlay: numbered giant links (Projects, Writing, About, Contact) and a featured project at the bottom.
- Footer: a "Have something to share? ——— Say hello ↗" row, a giant `yash/vardhan` wordmark with a grey slash, then © and social links.

## Pages
- **Home**:
  - dark hero with a canvas "slit" portrait (silhouette in horizontal strips that drift and tear near the pointer), the `home.headline` split over lines, the subline at the lower right, and a SCROLL marker
  - focus tracks as numbered rows
  - a featured project (CheckMate State)
  - the SolveRateHistogram section
  - a projects index list
  - a recognition sentence (from `home.highlights` and `about.awards`)
  - a scroll-revealed statement ("measure before you believe", from the about intro)
  - the latest notes on a light section
  - the about teaser, then the contact row
- **/work**: "Projects" title, intro text, count, and an Editorial/Index toggle. Projects without an image get a typographic tile.
- **/work/[slug]**: eyebrow, huge title, summary, a meta column (status, year, link), the cover, and the body in a narrow column.
- **/blog** (light): staggered title, category filter chips with counts, the newest post featured, and rows (N.0xx · title · summary · tag · date · read time).
- **/blog/[slug]** (light):
  - meta column (published, reading time, category)
  - sticky "On this note" contents list built from the h2s
  - body column
  - figures stay as dark panels; check Static.tsx callouts, code, tables and links on the light background
- **/about**: dark hero with the slit portrait and an intro statement, the intro paragraphs set large, an experience timeline (light), education and awards, and skills as a "short version" table from `home.stack`.
- **/contact** (new): big headline, the numbered underlined form (re-skinned ContactTerminal, same `/api/contact`), and email plus socials.
- **404**: already done; align it with the new fonts.

## Then
- Delete unused components (CardStack, SectionHeader, Typeline, Scramble, ProjectCard) once nothing imports them.
- Lint and build.
- Headless checks at 1440 and 390: overflow, one H1 per page, contrast, console errors.
- Review screenshots of every page type.
- Open a PR, check the Vercel preview, then ask before merging.

Reference screenshots were taken in the session scratchpad, which may be cleared. Re-capture them from the live site if needed.
