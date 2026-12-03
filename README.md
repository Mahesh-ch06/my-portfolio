# Chitikeshi Mahesh: portfolio

Personal portfolio of Chitikeshi Mahesh, a final-year B.Tech CSE (AI & ML) student at SR University. It has a story-led home page, four case studies (SRU Buddy, CampusOS, AI & ML Club Platform, UniSyntx) and a one-page brief that prints.

![Home page](docs/redesign/after/v3-desktop-fold.jpg)

## Stack

- React 18 + TypeScript + Vite 5. No CSS framework, no animation library.
- Every route is prerendered to static HTML at build time, with its own meta, Open Graph and JSON-LD. Pages work without JavaScript; React hydrates when it loads.
- Self-hosted subset fonts: Newsreader Display and IBM Plex Sans/Mono.
- Contact form via Web3Forms; optional Vercel Analytics.

## Develop

```bash
npm install
```

```bash
npm run dev
```

```bash
npm run check
```

`npm run check` runs typecheck, lint and a production build.

## Build

```bash
npm run build
```

This writes `dist/` with `index.html`, `work/<slug>/index.html`, `404.html`, `sitemap.xml` and `robots.txt`. Preview it with `npm run preview`.

- **Sub-path deploys:** `npm run build -- --base /my-path/`
- **Canonical and OG URLs:** set `VITE_PUBLIC_SITE_URL` (default `https://www.mahesh06.in`)
- **Vercel Analytics:** set `VITE_VERCEL_ANALYTICS=true`

Deploy targets already configured:

- GitHub Pages (`.github/workflows/pages.yml`)
- Vercel (`vercel.json`)
- Netlify (`netlify.toml`, `public/_redirects`)

## Editing content

All copy and facts live in `src/content/`:

| File | Holds |
|---|---|
| `profile.ts` | Name, contact details, education, internship, club |
| `work.tsx` | Case studies (sections, decisions, stack, links) and "Also built" |
| `record.ts` | Awards, credentials, timeline and toolkit |
| `sources.ts` | Sources behind the numbered citations |

Claims on the site link to a source (résumé, live site or repository). Please keep it that way.

After changing names, one-liners or stacks, regenerate the share images and icons (needs Playwright):

```bash
node scripts/og.mjs
```

## Design and quality

- [Audit and plan](docs/redesign/AUDIT_AND_PLAN.md): the audit of v1 and v2, the three design directions and the chosen system
- [Final report](docs/redesign/REPORT.md): before/after, test results (Lighthouse, axe, functional checks), scorecard and open questions
