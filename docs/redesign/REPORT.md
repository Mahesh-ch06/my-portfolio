# Portfolio redesign: final report

**Chitikeshi Mahesh · v3.1 · December 2026**

Plan and audit: [AUDIT_AND_PLAN.md](AUDIT_AND_PLAN.md). This report covers what was built, how it was tested, an honest score, and what still needs Mahesh's input.

![Before (v2) and after (v3), desktop first screen](before-after.jpg)

---

## 1. Summary

The template-style single page (v2) is now a prerendered, recruiter-first site in an **"engineering monograph"** style. It has a story-led home page, four case studies, a one-page brief that prints, and a résumé that opens in place on any device. Every claim on it is backed by the résumé, a live site or a public repository, and each claim links to its source.

### 1a. The hiring-manager pass (v3.1)

v3 was reviewed again as a hiring manager would see it in the first minute. These changes came out of that review:

| Finding on v3 | Change in v3.1 |
|---|---|
| The intro cut to the page abruptly | The hello drawing blurs out, then the black sheet lifts away with a thin signal-coloured edge while the hero and header rise in step. Same artwork and timing; Skip and Esc trigger the same hand-over |
| Résumé buttons downloaded a file or left the site, and phones can't show a PDF inside a page | **In-page résumé viewer** on every résumé button (header, hero, brief, contact, footer, case studies, ⌘K, citations). Sharp page images made from the PDF, with the PDF's six links still clickable, zoom (buttons or + / − / 0), Download PDF and Open PDF. Full-screen sheet on phones. Back, Esc, the close button and the backdrop all close it, and `/#resume` opens it directly. Without JavaScript the buttons still open the PDF |
| Too many sections (8) for a first-time visitor; Journey, Leadership and Evidence told one story three times; a skills list added length, not proof | **Work → Journey → Brief → Contact.** Leadership figures and competition results now sit inside the Journey timeline. The Toolkit section is gone (the core stack is in the Brief and every case study lists its stack). The LeetCode count is no longer shown on the site |
| Availability was only stated near the bottom | "Open to AI/ML and software engineering roles" sits under the hero actions |
| A busy header | The quick-actions button is icon + shortcut only (its name stays available to screen readers) |
| The 9-item source list at the end of the home page | Folded behind a toggle (opened automatically for print). The numbered notes still open each source in place |

The home page went from 8 sections to 4 plus the hero, and from about 11,400 px to 8,500 px tall at 1440 px wide.

| | v1 (Dec 2025) | v2 (before) | **v3.1 (this redesign)** |
|---|---|---|---|
| Overall score (weighted, §6) | ≈ 41 | ≈ 65 | **≈ 90** |
| Pages | 1 | 1 | Home + 4 case studies + 404, all prerendered; résumé viewer on every page |
| First screen says | Name and tagline | "I build AI for student life." with the internship as the title and an 88.5% pass-rate gauge | Who he is and the problem-first way he works; SRU Buddy told as a story, with sources and no percentages |
| Proof | Claims | Claims, a fake keyword chatbot | Numbered citations to résumé and live sites; results marked on the Journey timeline |
| Lighthouse mobile, home (Perf / A11y / BP / SEO) | 92 / 100 / 96 / 92 | 99 / 100 / 100 / 100 | **96 / 100 / 100 / 100** (case pages 98) |
| axe violations | not measured | not measured | **0** (48 page runs + 8 résumé viewer runs) |
| JS (gzip) | ≈ 75 KB | ≈ 57 KB | **71 KB** (1 KB over the 70 KB budget; the viewer and transition added 4 KB) |

## 2. Before / after

| Before | After |
|---|---|
| ![v2 desktop](before/v2-current-desktop-fold.jpg) | ![v3.1 desktop](after/v4-desktop-fold.jpg) |
| ![v2 mobile](before/v2-current-mobile-fold.jpg) | ![v3.1 mobile](after/v4-mobile-fold.jpg) |

**Résumé viewer**

| Desktop | Phone |
|---|---|
| ![Résumé viewer, desktop](after/v4-resume-viewer-desktop.jpg) | ![Résumé viewer, phone](after/v4-resume-viewer-mobile.jpg) |

More: [full home page](after/v3-desktop-full.jpg), [dark theme](after/v3-desktop-fold-dark.jpg), [SRU Buddy case study in Engineer view](after/v3-case-sru-buddy-engineer.jpg). The "hello" intro is unchanged ([before/hello-intro.jpg](before/hello-intro.jpg)).

## 3. Story and content decisions

**The story.** Every project Mahesh has built started from a campus problem he saw firsthand, so the hero says that in his voice, without hype:

> **I build software for problems I've seen up close.**
> At SR University, applicants kept asking the same questions: am I eligible, and what will it cost? During my internship at Kakatiya Solutions, I built the workflows behind SRU Buddy, the assistant that now answers them on the university's website.¹ I tested it on four rounds of 1,000 simulated students.²
> My other projects began the same way: a timetable that lists every section when you only need yours, a club run on spreadsheets, lost-and-found reports that never get matched.

The Journey section continues the story in order: joined SR University in 2023, then hackathons, then leading the AI & ML Club, then the internship. Competition results are tagged on their milestones, and the club milestone carries its figures (1,500+ students, 3 teams, 6+ events).

**Changes made on Mahesh's feedback**

- **No evaluation percentages anywhere.** The SRU Buddy pass rates are gone from the site, metadata and share images. The validation section describes the method only: four rounds of 1,000 simulated students, improved between rounds.
- **The internship is not presented as his title.** It is temporary, so the identity everywhere is "Final-year B.Tech CSE (AI & ML), SR University". The internship appears where it belongs: inside the SRU Buddy story, as a Journey chapter, as one row in the Brief, and on the SRU Buddy case study. JSON-LD no longer lists `worksFor`.
- **The old headline "Agentic AI, shipped — not just demoed." is retired** as too promotional.

**Honesty rules applied throughout**

- Only facts from the final résumé, the live SRU site, the club site or public GitHub. No invented users, adoption figures or metrics.
- Diagrams of CampusOS, the Club platform and UniSyntx are labelled as diagrams. They are not passed off as screenshots.
- The SRU Buddy figure is captioned "Illustrative walk-through of the workflow, not live data."
- Claims that were not on the final résumé, such as older v1 projects, are left out.

## 4. What was built

**Design system: "Shown, not claimed"**

- Paper `#f4f2ec`, ink `#141612`, one signal colour (vermilion `#c2410c`; `#ff8a57` in dark mode). Full light and dark themes, plus a print theme.
- Newsreader Display for headlines and IBM Plex Sans/Mono for text. All self-hosted and subset (98 KB of woff2 total; the two above-the-fold faces are preloaded).
- § numbered sections with a margin column, figure numbers and source numbers: the conventions of an engineering paper.
- A hand-drawn "m" monogram in the same pen line as the hello intro, used as the favicon, the apple-touch-icon and on the share cards.

**Signature experiences**

1. **The live workflow figure (Fig. 1).** It shows how SRU Buddy handles an applicant's question: understand → remember → ground → respond. There are three sample questions, and skipped steps are shown as dashed outlines. It plays once when scrolled into view and has a Replay button.
2. **View as Recruiter / Engineer.** Recruiter view is short and outcome-first. Engineer view adds architecture chains, decision records and tech labels on the figure. The choice is kept in `?view=engineer`, so a link can be shared in engineer mode.
3. **Numbered citations.** Each claim has a footnote that opens a source card (résumé line, live site or repo). Each page ends with a source list.
4. **Quick actions (⌘K / Ctrl K / "/").** This replaces the fake keyword chatbot from v2 with real actions: view or download the résumé, copy email, LinkedIn, GitHub, case studies, view and theme.
5. **The 60-second brief.** The whole profile on one screen, which prints to a one-page A4 candidate sheet with links back to the site.
6. **The hello intro**, with the same artwork, CSS and timing (the path data is byte-identical to v2). It plays once per session on the home page only and is skipped with reduced motion. It is now prerendered into the HTML, so it starts drawing at first paint instead of after a black screen while the JavaScript loads. With JavaScript off, the page simply shows. When it ends, the drawing blurs out and the black sheet lifts away like a curtain, with the hero and header entering in step.
7. **The résumé, in place.** Every résumé button opens a viewer instead of a download or a new tab (see §1a). It is built for phones first: page images instead of an embedded PDF, a full-screen sheet, and the Back button closes it instead of leaving the site.

**Pages:** Home (Hero, Work, Journey, Brief, Contact), case studies for SRU Buddy, CampusOS, the AI & ML Club Platform and UniSyntx, and a 404 page.

**Engineering**

- React 18 + TypeScript + Vite 5. There is no CSS framework and no animation library.
- `scripts/build.mjs` builds the client, then an SSR bundle, then prerenders every route to static HTML with its own title, description, canonical URL, Open Graph/Twitter tags and JSON-LD. It also writes `sitemap.xml`, `robots.txt` and `404.html`.
- The pages work without JavaScript. With JavaScript, React hydrates only when the HTML matches the route, which protects against hosts that serve the wrong fallback page.
- A tiny history router with view transitions. It moves focus to the new page heading, jumps straight to `/#section` links, and restores the scroll position on Back/Forward.
- The intro overlay is prerendered on the home page. CSS shows it only when the head script decides it should play; JavaScript takes over the timing from first paint; a 4 s fail-safe applies if JavaScript never runs.
- `scripts/og.mjs` regenerates the five 1200×630 share cards and the icons from the site's own content and fonts.
- `scripts/resume.mjs` renders the résumé PDF to WebP page images (1000, 1700 and 2400 px wide; the browser picks one by screen and zoom) and reads the PDF's link areas, so the viewer can keep them clickable. Images load only when someone hovers, focuses or opens a résumé button.
- Deploys: GitHub Pages workflow (unchanged command), Vercel (`trailingSlash`) and Netlify (`/portfolio/*` sub-path).

## 5. Test results

All results come from the production build served locally (`vite preview`), on 3 December 2026.

**Lighthouse 12** (final build, default simulated throttling)

| Page | Preset | Performance | Accessibility | Best practices | SEO | FCP | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|---|---|
| Home | Mobile | 96 (2 runs) | 100 | 100 | 100 | 2.0 s | 2.3–2.4 s | 0 | 15–29 ms |
| Home | Desktop | 99 | 100 | 100 | 100 | 0.4 s | 0.5 s | 0 | 0 ms |
| SRU Buddy | Mobile | 98 | 100 | 100 | 100 | 1.8 s | 2.1 s | 0 | 21–25 ms |
| SRU Buddy | Desktop | 100 | 100 | 100 | 100 | 0.4 s | 0.4 s | 0.001 | 0 ms |
| CampusOS | Mobile | 98 | 100 | 100 | 100 | 1.7 s | 2.1 s | 0 | 40 ms |
| CampusOS | Desktop | 100 | 100 | 100 | 100 | 0.4 s | 0.4 s | 0 | 0 ms |

What holds the mobile home page back:

- **The intro.** The home page's LCP element is the intro's "I'm Mahesh.." line, and Speed Index includes the 1.9 s the intro covers the page. Case pages, which have no intro, score 98.
- **Prerendering made the page bigger.** The home page is a full prerendered document (≈ 14 KB gzipped HTML, about 1,200 elements). v2 was a small client-rendered page, so its mobile home score was higher (99, LCP 1.6 s). This regression is the cost of having every page readable without JavaScript and by search engines.
- **Prerendering the intro was measured both ways.** With real (devtools) throttling it cut first paint and LCP from 2.2 s to 1.8 s and Speed Index from 4.2 s to 3.8 s. The overall score stayed the same (93–94) because hydration now runs after first paint and counts as blocking time.
- **Tried and reverted:**
  - Inlining the stylesheet: no gain, and larger HTML.
  - Removing the font preloads: FCP got worse (2.3 s).
  - Preloading the intro's font: no measurable change.
- **Not fixed:** a possible 15 KB saving on the SRU Buddy screenshot, which is already about right for 2× screens.

**Accessibility (axe-core, WCAG 2.0–2.2 A/AA plus best practice)**

- **0 violations** across 6 routes × light/dark × Recruiter/Engineer × desktop/mobile (48 runs), and with the résumé viewer open in light/dark × desktop/phone × 100%/200% zoom (8 runs).
- The viewer's link areas over the page image are as small as the text they cover (8 px tall on a phone), below the 24 px target size. They are kept for mouse and touch as a convenience, hidden from the keyboard and screen readers, and the same links are offered at full size: the PDF itself, and email, phone, LinkedIn and GitHub buttons in the viewer.
- One issue was found and fixed: the skipped steps in Fig. 1 had 1.8:1 contrast.
- Also covered:
  - skip link, landmarks and one `h1` per page;
  - keyboard operation of the palette (combobox/listbox), the view switch (radiogroup with arrow keys), citations (Escape closes) and the mobile menu;
  - `prefers-reduced-motion` respected everywhere;
  - a text step list provided in place of the animated figure for screen readers.

**Functional checks (Playwright): 27 / 27 site checks and 33 / 33 résumé viewer checks pass**

- Intro shows on the first visit, is remembered for the session, and is skipped with reduced motion.
- ⌘K, Ctrl K and "/" open the palette; it filters; Enter navigates; Escape closes.
- Citations open and close.
- The engineer view persists in the URL, localStorage and across navigation.
- Theme toggles and persists.
- Focus moves to the page heading on navigation, and the title updates.
- `/#contact` from a case page lands on the section.
- Back returns to the previous scroll position.
- The contact form needs its fields.
- The intro paints before JavaScript loads, becomes modal on hydration without restarting the drawing, and Escape skips it.
- The brief prints on one A4 page.
- Unknown routes show the 404 page.
- The mobile menu opens, closes and navigates.
- No page errors.

Résumé viewer (desktop, iPhone 13 and Pixel 7):

- Every trigger opens it: header, hero, footer, ⌘K, case study, and `/#resume` (which then tidies the URL).
- Focus moves to the pages, so arrow keys scroll straight away; it returns to the trigger on close.
- Esc, the close button, the backdrop and Back all close it, keep the scroll position and remove the history entry; Forward reopens it.
- Zoom goes 100 / 150 / 200 %, keeps the middle of the view in place, and loads a sharper image when needed.
- On phones it is a full-screen sheet, the page fits the width with no sideways scroll, and every control is at least 40 px.
- Without JavaScript all triggers link to the PDF.

**Layout**

- No horizontal overflow on any route at 320, 360, 375, 390, 414, 430, 568, 768, 1024, 1280, 1440 or 1920 px.
- Two overflows were found and fixed: the 390 px header and the 320 px hero button.
- No console errors on any route.

**Code**

- `npm run typecheck` and `npm run lint` are clean.
- JS is 25 KB (app) + 45 KB (React vendor) gzipped. CSS is 11 KB gzipped. The résumé images (130–350 KB) load only on demand.

## 6. Weighted scorecard (honest)

Scores are weighted points, in the same units as the baseline in [AUDIT_AND_PLAN.md §10](AUDIT_AND_PLAN.md).

| Category (weight) | v1 | v2 | v3 | **v3.1** | Evidence for v3.1 |
|---|:-:|:-:|:-:|:-:|---|
| First impression (15) | 6 | 10.5 | 13.5 | **13.75** | Distinctive editorial first screen, a clear story headline, the live figure, availability stated, an intro that hands over to the page instead of cutting |
| Visual originality (15) | 3 | 9.75 | 12.75 | **12.75** | The monograph system is original to him, though editorial-serif portfolios exist as a genre |
| Recruiter appeal (15) | 6 | 9 | 12.75 | **13.5** | Résumé readable in place on any phone, four sections instead of eight, results on one timeline, printable brief. Held back by no outcome metric and three projects without screenshots |
| UI/UX quality (10) | 4 | 7 | 9 | **9.25** | Consistent components and states; the viewer handles Back, Esc, backdrop, focus return and zoom anchoring |
| Project storytelling (10) | 3 | 4 | 8.5 | **8.5** | Problem → role → how → decisions → validation → outcome. The decision records still need Mahesh's confirmation |
| Technical credibility (10) | 3 | 5.5 | 8.5 | **8.5** | Engineer view, architecture, decisions. No public SRU Buddy code, and no metrics by choice |
| Mobile (5) | 2.5 | 3.5 | 4.5 | **4.75** | Same content and features, no overflow from 320 px, full-width actions, and the résumé no longer depends on the phone's PDF support |
| Performance (5) | 4 | 4.75 | 4.5 | **4.5** | Lighthouse 96–100; mobile home still below v2's 99 (see §5); JS 1 KB over budget |
| Accessibility (5) | 4.25 | 4.5 | 4.75 | **4.75** | axe 0 across pages and the viewer, keyboard and reduced motion verified. No manual screen-reader pass yet |
| Personal branding (5) | 1.5 | 2.5 | 4.25 | **4.5** | Monogram, the hello intro and its curtain hand-over, a consistent voice |
| Navigation & contact (5) | 3 | 4 | 4.75 | **5** | Résumé in place from every page, ⌘K actions, copy email, contact form, print brief, a four-item nav |
| **Total (100)** | **≈ 41** | **≈ 65** | **≈ 88** | **≈ 90** | |

**Why 90 and not 95.** The remaining gap is content only Mahesh can supply. Inventing it is not an option.

1. **Real screenshots** of CampusOS, the Club platform and UniSyntx. These would replace the diagrams as Fig. 2 on each case study (+2–3).
2. **One outcome signal for SRU Buddy that he is comfortable publishing**: a short quote from the university or Kakatiya Solutions, a usage figure he is allowed to share, or a 20-second screen recording of a real conversation (+2).
3. **Confirmed decision records** on each case study, and a status and link for CampusOS (+1).
4. **A manual screen-reader pass** (VoiceOver/NVDA) and a check on the production domain (+0.5).

**Persona notes**

- **Recruiter:** finds the name, degree, graduation date, availability, résumé and a live product within 10 seconds, and reads the résumé without leaving the page. The Brief answers the screening questions.
- **Hiring manager:** the story ("problems I've seen up close") reads as initiative without overclaiming. Would want one outcome signal.
- **Senior engineer:** Engineer view and the decision records are the right depth. Would ask for code or a demo video.
- **Designer:** cohesive system with restrained motion. The figures are the strongest element. The diagrams are fine, but screenshots would be better.
- **Accessibility specialist:** passes automated checks; reduced motion, focus order and the text fallback for the figure are handled.
- **Mobile visitor:** everything is available, and the main actions are full-width on phones. The hero is long because the story text comes before the figure, which is intentional.

## 7. Assumptions to confirm

| # | Assumption | Where |
|---|---|---|
| 1 | Open to "AI/ML and software engineering roles" | Hero, Brief, Contact (`src/content/profile.ts` → `seeking`) |
| 2 | "Applicants kept asking the same questions" as the SRU Buddy origin, and the wording of the problem lines for the other projects | Hero (`src/pages/Home.tsx`) |
| 3 | Decision-record rationales (drafted from the stack and résumé) | Engineer view on each case study (`src/content/work.tsx`) |
| 4 | CampusOS: no status or link shown | `src/content/work.tsx` |
| 5 | Phone number shown publicly on the Brief and Contact | `src/content/profile.ts` |
| 6 | Canonical domain `https://www.mahesh06.in` (override with `VITE_PUBLIC_SITE_URL`) | `scripts/build.mjs` |
| 7 | "Final-year" for the 2026–27 academic year | Hero, Brief |
| 8 | The résumé PDF still lists the SRU Buddy pass rates (79.4% → 88.5%), which the site itself no longer shows. The viewer shows the PDF as it is. To remove them there too, update the PDF and run `node scripts/resume.mjs` | `public/Resume_Mahesh.pdf` |

## 8. Limitations

- The live SRU, demo and club sites were not reachable from the build environment (network policy), so links to them were checked by URL only.
- Lighthouse ran against a local preview, not the production host. Expect small differences from CDN and HTTP/2 behaviour.
- Vercel Analytics loads only when `VITE_VERCEL_ANALYTICS` is set at build time.
- The contact form posts to Web3Forms using the existing public access key. It was not submitted during testing, to avoid sending a real message.

## 9. Maintaining it

- **Content:** `src/content/` (`profile.ts`, `work.tsx`, `record.ts`, `sources.ts`; `resume-pages.json` is generated).
- **Share images:** after a content change, run `node scripts/og.mjs` (needs Playwright).
- **Résumé:** after replacing `public/Resume_Mahesh.pdf`, run `node scripts/resume.mjs` (needs Playwright and poppler) to refresh the viewer's page images and links.
- **Build:** `npm run build`, or `npm run build -- --base /sub-path/` for a sub-path.
