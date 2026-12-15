# tatyanaamugo.com

Tatyana Amugo's portfolio. Next.js (App Router) + TypeScript on Netlify, with GSAP (ScrollTrigger,
SplitText) and Lenis for motion.

## Develop

```bash
npm install
npm run dev        # http://localhost:3000
npm run lint
npm run typecheck
npm run build
npm run verify     # checks the build: metadata, cards, JSON-LD, links, PDF, redirects, no-JS
```

## Content

All copy is Tatyana's own and lives in `content/` — edit it there, not in components:

| File | What |
| --- | --- |
| `content/site.ts` | Hero, About, section titles, links, email, nav, SEO title/description |
| `content/projects.ts` | Featured Projects (each also gets a page at `/work/<slug>`) |
| `content/experience.ts`, `skills.ts`, `education.ts`, `proof.ts` | The rest of the page |
| `content/media.ts` | Screenshots shown with each project |

## Motion

- `lib/motion.ts` — GSAP plugins and the site's single easing curve
- `components/motion/Shell.tsx` — Lenis smooth scroll, intro state, page-transition curtain
- `components/motion/Loader.tsx` — the "Hello" intro (plays once per session; skipped for
  reduced-motion users)
- `components/motion/SplitHeading.tsx` / `Reveal.tsx` — scroll reveals

Animated elements are only hidden when JavaScript runs (`.js` on `<html>`), so the page is fully
readable without it.

### Small touches

- **Margin notes** (`FreshNote.tsx`): a handwritten "Fresh ink" beside posts from the last two
  months, and "New" beside a project whose `addedAt` (ISO date in `content/projects.ts`) is that
  recent. Each note writes itself once per visit. The pen strokes come from `lib/hand`, a
  single-stroke font (EMS Readability Italic, SIL OFL, licence in `lib/hand/OFL.txt`). Hindi,
  Chinese and accessibility mode get a plain italic note instead.
- **Monogram**: tap the nav monogram three times to sweep her name's weight; five times for
  "Hello" in every site language (`HelloTour.tsx`). Both skip under reduced motion.
- **Demo videos**: project pages with a YouTube demo show a poster that links to YouTube.
  Clicking it swaps in a youtube-nocookie player, so nothing loads from Google before then.
  `npm run verify` checks this.
- Projects without a screenshot show their drawn visual (`ProjectVisual.tsx`) on their page.

## Sharing and search

Each page sets its full metadata through `pageMetadata()` in `lib/seo.tsx`. Next.js replaces
a parent's `openGraph`, `twitter` and `alternates` rather than merging them, so pages must not
set those fields by hand. Each page also emits one JSON-LD graph: the page node, Person and
WebSite, plus breadcrumbs, the project and its demo video where they apply.

- **Social cards**: static 1200 × 630 JPEGs in `public/og/`, under 300 KB (some messaging apps
  skip larger previews). They are drawn in `lib/og.tsx` and saved by `npm run build && npm run
  generate:og`. Rerun that after changing a title, the hero copy or a project's visual, or adding
  a project. Home and Resume show her portrait. Project cards lead with the project title and the
  same visual as the project's card on the home page. The cards are files rather than routes
  because sharp, which encodes them, fails to load in Netlify's server function.
- **Preview film**: `public/videos/hello.mp4`, the real intro recorded frame by frame
  (10 s, 1280 × 720, 24 fps, silent H.264, faststart). Only the home page links it: apps that
  prefer video would otherwise show the same film for every project. After changing the intro
  or the hero, run `npm run build && npm run capture:film`. This needs Playwright and ffmpeg.
- **Résumé PDF**: `public/resume.pdf`, printed from `/resume` with the print stylesheet. After
  changing experience, projects, education or skills, run `npm run build && npm run generate:resume`.
  `npm run verify` fails if the PDF is missing a heading that `/resume` has.
- **Sitemap dates** come from `CONTENT_UPDATED` in `content/site.ts`. Bump it when the copy changes.
- **Icons**: `npm run generate:favicons` builds every icon from `assets/monogram-mask.png`,
  cream on berry.
- **Redirects** from her earlier site live in `lib/redirects.json` (301s). Security and
  cache headers are set in `next.config.ts`.

## Contact




Contact is by email (`PERSON.email` in `content/site.ts`) and her social links; there is no form.
