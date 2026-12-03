# Portfolio redesign: final report

**Chitikeshi Mahesh · v4.1 · December 2026**

Plan and audit: [AUDIT_AND_PLAN.md](AUDIT_AND_PLAN.md). This report covers what was built, how it was tested, an honest score, and what still needs Mahesh's input.

![Before (v2) and after (v3), desktop first screen](before-after.jpg)

---

## 1. Summary

The template-style single page (v2) is now a prerendered, recruiter-first site in an **"engineering monograph"** style. It has:

- a story-led home page;
- four case studies;
- a résumé that opens in place on any device;
- a one-page brief that prints.

Every claim on it comes from the résumé, a live site or a public repository, and the live sites, demos and code are linked where the claim is made.

v4 is the result of a second, stricter hiring-manager review of v3.1 (§1a). It repositions Mahesh as a **software and AI engineer** rather than a student, makes every project scannable in a few seconds, puts problem, contribution and validation on the first screen of each case study, removes the last repeated section, and adds a Content Security Policy and security headers.

### 1a. v4.1: Mahesh's review

Mahesh reviewed v4 on his phone and asked for two things: fix a tab whose label disappeared, and make sure the site doesn't feel AI-generated.

| Finding | Change in v4.1 |
|---|---|
| **Bug: the selected tab in Fig. 1 went blank on phones.** Phones keep a button in its hover state after a tap. The hover rule set the text to ink, and it was more specific than the selected style, so the tapped tab showed ink text on an ink background. The CampusOS figure's toggle had the same bug | Hover styles now apply only on devices with a real pointer, and never to the selected option. Tested by tapping every tab on a phone and hovering every tab with a mouse, in both themes, on all three figures; a regression check is in the test suite |
| **Numbered citation chips** (`1`, `2`, `3` in tinted boxes after sentences) and a "Sources & verification" block. They look like an AI chatbot's answer, which is the strongest "generated" signal on the page | Removed. Where a note pointed at a live site or demo, the words themselves are now the link; the résumé is one click away everywhere |
| **"Journey"**, a word that AI-written profiles overuse | The section is **About**. Old `/#journey` links still land on it |
| **Slogan lines**: "Your next class, not the whole timetable." (the "X, not Y" pattern), "The answer is personal from the first screen." | Replaced with plain descriptions: "Shows a student their own classes from the university timetable." |
| **A big-number stat block** under the club milestone (1,500+ / 3 / 6+) | One sentence with the same résumé facts: "Led the technical, design and outreach teams for a club of 1,500+ students and organised 6+ workshops, hackathons and guest talks." |
| **Template CTAs**: "Hiring for an AI/ML or software engineering role? Let's talk." and the same "I'm happy to walk through the architecture, the trade-offs and what I'd change next" on every case study | "The quickest way to reach me is email." and "Questions about CampusOS? Email me and I'll explain how it works in more detail." |
| **Four numbering systems on one page** (§ sections, project 01–04, figures, notes) | Project and "Case study 01" numbers removed; the § sections and figure numbers stay |
| **A four-item list sentence** introducing the projects | "Each of these started with a problem I saw on campus." |
| Figure captions written as taglines ("Two reports become one match.") | Plain captions that start with "Diagram:" so nobody mistakes them for screenshots |

A scan of all copy for stock AI vocabulary (seamless, leverage, robust, passionate, journey, unlock, showcase, cutting-edge, "not just…" and similar) finds none.

**Also completed in v4.1**

| Item | What was done |
|---|---|
| **Pass rates in the résumé PDF** | The PDF served by the site (and shown in the viewer) no longer has "from 79.4% to 88.5%". The bullet now reads "Improved the pass rate of code-generated responses across four evaluation rounds of 1,000 simulated students each." It was rewritten in the résumé's own font (Carlito, 10.5 pt, same position and colour), so the line wraps as LibreOffice would and nothing else on the page moves. A pixel comparison confirms only that bullet changed; all six links still work. The viewer images were regenerated. Mahesh's own copy of the résumé outside the site is unchanged |
| **Screen-reader review** | The accessibility tree (what VoiceOver and NVDA read) was reviewed for every page. Fixed: Fig. 1 is now announced by its title instead of its footnote; the "·" separators in the project facts, hero line and timeline tags now come with spoken pauses instead of running words together; Fig. 5 is now a list like Fig. 4; labels in the diagrams and step list are followed by a spoken colon. No visual change (pixel-compared) |
| **New SRU Buddy screenshot** | The university's site refuses automated browsers (Cloudflare returns 403), so Mahesh took the screenshot of the live widget himself. It was cropped to the widget (removing bits of the page behind it), given transparent rounded corners, and saved as a 39 KB WebP. Its size is reserved before it loads, so the page doesn't shift (CLS 0.002). It replaces the older capture, whose header still said "Setting up…" |
| **Test suite** | The résumé viewer's no-JavaScript check expected five triggers on the home page; two of them were in the citation cards removed above. It now expects the four that remain (header, hero, contact, footer), all of which open the PDF |

**Still to do (needs Mahesh)**

- **The club website could not be reached.** With `sruaiml.club` allowed in the environment, the network proxy still reported "upstream dial failed" for both `sruaiml.club` and `www.sruaiml.club`: it could not open a connection to the site at all. The site may be down or its domain may not resolve. The portfolio and the résumé both link to it, so this is worth checking from a normal browser. A screenshot of it would also make a good Fig. 2 for the Club case study.

### 1b. The v4 review: what a hiring manager would still object to in v3.1

Each finding is graded by how much it would cost him in a real screening.

| Severity | Finding on v3.1 | Change in v4 |
|---|---|---|
| **Critical** | **He read as a student first.** The page title, share card, footer and brief all led with "Final-year B.Tech CSE (AI & ML)". A recruiter filtering for engineers sees a student before they see the work | The identity is now **"Software & AI engineer"** in the hero, page title, meta description, share card, footer and printed brief. The degree and graduation date stay right beside it, so nothing is hidden or overstated |
| **Critical** | **On a 1280 × 720 laptop, the hero's actions were below the fold.** A second paragraph pushed them down; at 1440 × 900 the facts row was cut off | The second paragraph moved to the Work section, where it introduces the projects. Measured now: the CTAs end at 657 px and the GitHub/LinkedIn links at 711 px on 1280 × 720; at 1440 × 900 the whole hero, including the facts row (887 px), is visible |
| **Major** | **GitHub and LinkedIn were three scrolls away** (footer, contact, ⌘K) | Both sit in the hero, next to "Open to AI/ML and software engineering roles" |
| **Major** | **The Work section was prose.** His contribution was buried in paragraphs, and a separate metadata block repeated role, dates and stack | Each project now has a status, role and period line, a **"What I built"** line, and the stack. The metadata block is gone. Wide screens alternate the layout so four projects don't read as a list of cards |
| **Major** | **A case study's first screen showed only the title.** Problem, contribution and validation sat in a summary below two figures | **Problem / What I built / How I validated it** now sits in the case study's hero, beside the title, role, status and stack. The separate summary section was removed |
| **Major** | **The on-screen Brief told the story a third time** (after the hero facts and the Journey), adding about 1,700 px | The brief is now **print-only**: "Print one-page brief" in Contact and in ⌘K prints the same one-page A4 sheet. The nav is three items: Work, Journey (now About), Contact |
| **Major** | **No Content Security Policy or security headers** | A build-time CSP allows only the site's own scripts (the inline head scripts are allowed by SHA-256 hash) and only Web3Forms for the contact form. `vercel.json` and `netlify.toml` add `nosniff`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options: DENY` and `frame-ancestors 'none'` |
| Minor | On phones and tablets, the figure came before the key facts | Under 1080 px, the facts row comes before the figure |
| Minor | Case pages shifted when the lazy screenshot loaded (CLS 0.044 on desktop) | The screenshot's width is set from its known ratio, so its box is reserved before it loads. CLS is now 0.001 |
| Minor | The "sru.edu.in ↗" link could wrap with its arrow alone on the next line; the printed brief's contact block was misaligned | Both fixed |

**Result.** The home page went from 8,477 to 6,768 px tall at 1440 px wide, and from 13,243 to 10,356 px on an iPhone 13. Nothing was removed that a recruiter needs: every fact that was on the on-screen brief is still in the hero, the timeline or the printed brief.

### 1c. Earlier: the v3.1 pass

| Finding on v3 | Change in v3.1 |
|---|---|
| The intro cut to the page abruptly | The hello drawing blurs out, then the black sheet lifts away with a thin signal-coloured edge while the hero and header rise in step |
| Résumé buttons downloaded a file or left the site | **In-page résumé viewer** on every résumé button, built for phones first (§4) |
| Too many sections (8) | Leadership figures and competition results moved into the Journey timeline. The skills list and LeetCode count were removed |

### 1d. At a glance

| | v1 (Dec 2025) | v2 (before) | v3.1 | **v4 (now)** |
|---|---|---|---|---|
| Overall score (weighted, §6) | ≈ 41 | ≈ 65 | ≈ 90 | **≈ 92** |
| Says who he is | Name and tagline | "I build AI for student life", with the internship as his title | Final-year B.Tech student | **Software & AI engineer**, graduating May 2027 |
| Home sections | 1 page | 1 page | Hero, Work, Journey, Brief, Contact | **Hero, Work, About, Contact** (brief prints) |
| Lighthouse mobile, home (Perf / A11y / BP / SEO) | 92 / 100 / 96 / 92 | 99 / 100 / 100 / 100 | 96 / 100 / 100 / 100 | **95 / 100 / 100 / 100** (case pages 99) |
| axe violations | not measured | not measured | 0 | **0** (48 page runs + 8 résumé viewer runs) |
| Content Security Policy | none | none | none | **Yes**, with SHA-256 script hashes |
| JS (gzip) | ≈ 75 KB | ≈ 57 KB | ≈ 71 KB | **≈ 70 KB** |

## 2. Before / after

| Before (v2) | After (v4) |
|---|---|
| ![v2 desktop](before/v2-current-desktop-fold.jpg) | ![v4 desktop](after/v4-desktop-fold.jpg) |
| ![v2 mobile](before/v2-current-mobile-fold.jpg) | ![v4 mobile](after/v4-mobile-fold.jpg) |

**A case study's first screen (v4):** problem, contribution and validation beside the title.

![SRU Buddy case study, desktop](after/v4-case-sru-buddy.jpg)

**Résumé viewer**

| Desktop | Phone |
|---|---|
| ![Résumé viewer, desktop](after/v4-resume-viewer-desktop.jpg) | ![Résumé viewer, phone](after/v4-resume-viewer-mobile.jpg) |

More: [full home page](after/v4-desktop-full.jpg), [dark theme](after/v4-desktop-fold-dark.jpg), [SRU Buddy case study in Engineer view (v3)](after/v3-case-sru-buddy-engineer.jpg). The "hello" intro is unchanged ([before/hello-intro.jpg](before/hello-intro.jpg)).

## 3. Story and content decisions

**Positioning.** He is presented as what he does, **a software and AI engineer**, with the facts that make it credible right next to it: SRU Buddy is live on SR University's website, he led a 1,500-student club and built its platform, and he graduates in May 2027. "Emerging" is conveyed by those facts, not by a label.

**The story.** Every project he has built started from a campus problem he saw firsthand, so the hero says that in his voice, without hype:

> **I build software for problems I've seen up close.**
> At SR University, applicants kept asking the same questions: am I eligible, and what will it cost? During my internship at Kakatiya Solutions, I built the workflows behind SRU Buddy, the assistant that now answers them on the university's website.¹ I tested it on four rounds of 1,000 simulated students.²

The Work section continues it ("Each of these started with a problem I saw on campus."), and About tells it in order: SR University in 2023, hackathons, leading the AI & ML Club, the internship, graduation.

**Every project answers the same questions**, in the same places:

| Question | Home page | Case study |
|---|---|---|
| What problem? | One-line summary | Hero: **Problem** |
| What did he do? | **What I built**, role, period | Hero: **What I built**, role, status, period |
| How was it built? | Stack; architecture chain in Engineer view | Fig. 1, architecture, decision records (Engineer view) |
| Did it work? | Status (Live) | Hero: **How I validated it**; Validation and Outcome sections |
| Can I see it? | Case study, live site, demo, notes | Same links in the hero and in the Outcome section |

**Changes made on Mahesh's feedback**

- **No evaluation percentages anywhere.** The SRU Buddy pass rates are gone from the site, metadata and share images. The validation section describes the method only: four rounds of 1,000 simulated students, improved between rounds.
- **The internship is not presented as his identity.** It is temporary. It appears where it belongs: in the SRU Buddy story, as a chapter in About, as one row in the printed brief, and on the SRU Buddy case study. JSON-LD does not list `worksFor`.
- **The old headline "Agentic AI, shipped — not just demoed." is retired** as too promotional.

**Honesty rules applied throughout**

- Only facts from the final résumé, the live SRU site, the club site or public GitHub. No invented users, adoption figures, metrics or testimonials.
- Diagrams of CampusOS, the Club platform and UniSyntx are labelled as diagrams. They are not passed off as screenshots.
- The SRU Buddy figure is captioned "A simplified example of the workflow, not live data."
- Claims that were not on the final résumé, such as older v1 projects, are left out.

## 4. What was built

**Design system: "Shown, not claimed"**

- Paper `#f4f2ec`, ink `#141612`, one signal colour (vermilion `#c2410c`; `#ff8a57` in dark mode). Full light and dark themes, plus a print theme.
- Newsreader Display for headlines and IBM Plex Sans/Mono for text. All self-hosted and subset (98 KB of woff2 total; the two above-the-fold faces are preloaded, with metric-matched fallbacks).
- § numbered sections with a margin column and numbered figures: the conventions of an engineering paper.
- A hand-drawn "m" monogram in the same pen line as the hello intro, used as the favicon, the apple-touch-icon and on the share cards.
- No gradients, glassmorphism, stock illustrations, fake stats or testimonials.

**Signature experiences**

1. **The live workflow figure (Fig. 1).** It shows how SRU Buddy handles an applicant's question: understand → remember → ground → respond. There are three sample questions, and skipped steps are shown as dashed outlines. It plays once when scrolled into view and has a Replay button.
2. **View as Recruiter / Engineer.** Recruiter view is short and outcome-first. Engineer view adds architecture chains, decision records and tech labels on the figure. The choice is kept in `?view=engineer`, so a link can be shared in engineer mode.
3. **Evidence in place.** Claims link straight to what proves them: the live SRU Buddy page, the demo, the club site, the code. (Numbered citation chips were tried in v3–v4 and removed in v4.1 because they read like a chatbot's answer.)
4. **Quick actions (⌘K / Ctrl K / "/").** View or download the résumé, copy email, LinkedIn, GitHub, case studies, view, theme, and (on the home page) print the one-page brief.
5. **The one-page brief.** The whole profile on one A4 sheet, printed from Contact or ⌘K, with links back to the site.
6. **The hello intro**, with the same artwork, CSS and timing (the path data is byte-identical to v2). It plays once per session on the home page only and is skipped with reduced motion. It is prerendered, so it starts drawing at first paint. When it ends, the drawing blurs out and the black sheet lifts away like a curtain.
7. **The résumé, in place.** Every résumé button opens a viewer instead of a download or a new tab. It is built for phones first: page images instead of an embedded PDF, the PDF's links still clickable, zoom, a full-screen sheet, and the Back button closes it instead of leaving the site. Without JavaScript, the buttons open the PDF.

**Pages:** Home (Hero, Work, About, Contact), case studies for SRU Buddy, CampusOS, the AI & ML Club Platform and UniSyntx, and a 404 page.

**Engineering**

- React 18 + TypeScript + Vite 5. There is no CSS framework and no animation library.
- `scripts/build.mjs` builds the client, then an SSR bundle, then prerenders every route to static HTML with its own title, description, canonical URL, Open Graph/Twitter tags and JSON-LD. It also writes `sitemap.xml`, `robots.txt` and `404.html`.
- **Security.** The build hashes every inline script and writes a Content Security Policy into each page: scripts only from the site itself or with a matching hash, connections only to the site and Web3Forms, no plugins, and `base-uri` and `form-action` locked to the site. Vercel and Netlify also send `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options: DENY` and `frame-ancestors 'none'`.
- The pages work without JavaScript. With JavaScript, React hydrates only when the HTML matches the route, which protects against hosts that serve the wrong fallback page.
- A tiny history router with view transitions. It moves focus to the new page heading, jumps straight to `/#section` links, and restores the scroll position on Back/Forward.
- `scripts/og.mjs` regenerates the five 1200×630 share cards and the icons from the site's own content and fonts.
- `scripts/resume.mjs` renders the résumé PDF to WebP page images (1000, 1700 and 2400 px wide) and reads the PDF's link areas, so the viewer can keep them clickable. Images load only when someone hovers, focuses or opens a résumé button.
- Deploys: GitHub Pages workflow (unchanged command), Vercel (`trailingSlash`) and Netlify (`/portfolio/*` sub-path).

## 5. Test results

All results come from the production build served locally (`vite preview`), on 3 December 2026.

**Lighthouse 12** (final build, default simulated throttling)

| Page | Preset | Performance | Accessibility | Best practices | SEO | FCP | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|---|---|
| Home | Mobile | 95–96 (3 runs) | 100 | 100 | 100 | 1.9 s | 2.4–2.5 s | 0 | 20–30 ms |
| Home | Desktop | 99 | 100 | 100 | 100 | 0.4 s | 0.5–0.6 s | 0 | 0 ms |
| SRU Buddy | Mobile | 99 | 100 | 100 | 100 | 1.5 s | 2.0–2.1 s | 0 | 20 ms |
| SRU Buddy | Desktop | 100 | 100 | 100 | 100 | 0.3 s | 0.4 s | 0.001 | 0 ms |
| CampusOS | Mobile | 99 | 100 | 100 | 100 | 1.5 s | 2.0 s | 0 | 30 ms |
| CampusOS | Desktop | 100 | 100 | 100 | 100 | 0.3 s | 0.4 s | 0 | 0 ms |

What holds the mobile home page at 95:

- **The intro.** The home page's LCP element is the intro's "I'm Mahesh.." lettering, and Speed Index includes the time the intro covers the page. Case pages, which have no intro, score 99. The intro was kept unchanged at Mahesh's request.
- **Prerendering.** The home page is a full prerendered document (≈ 14 KB gzipped HTML). v2 was a small client-rendered page and scored 99 on mobile, but it was blank without JavaScript and to most crawlers.
- **Tried earlier and reverted:** inlining the stylesheet (no gain, larger HTML), removing the font preloads (FCP got worse), preloading the intro's font (no change).

**Security (Playwright, with the CSP active)**

- 0 CSP violations across all six routes, with and without the intro, and with the résumé viewer open.
- An injected inline script and a script from another origin are both blocked.

**Accessibility (axe-core, WCAG 2.0–2.2 A/AA plus best practice)**

- **0 violations** across 6 routes × light/dark × Recruiter/Engineer × desktop/mobile (48 runs), and with the résumé viewer open in light/dark × desktop/phone × 100%/200% zoom (8 runs).
- The viewer's link areas over the page image are as small as the text they cover. They are kept for mouse and touch as a convenience, hidden from the keyboard and screen readers, and the same links are offered at full size in the viewer's footer.
- Also covered: skip link, landmarks and one `h1` per page; keyboard operation of the palette, the view switch, the figure tabs and the mobile menu; `prefers-reduced-motion` respected everywhere; a text step list in place of the animated figure for screen readers.

**Functional checks (Playwright): 28 / 28 site checks and 33 / 33 résumé viewer checks pass**

- Intro shows on the first visit, is remembered for the session, is skipped with reduced motion, paints before JavaScript loads, and Escape skips it.
- ⌘K, Ctrl K and "/" open the palette; it filters; Enter navigates; Escape closes.
- The selected figure tab stays readable when hovered; old `/#journey` links land on About. The engineer view persists in the URL, localStorage and across navigation. Theme toggles and persists.
- Focus moves to the page heading on navigation, and the title updates. `/#contact` from a case page lands on the section. Back returns to the previous scroll position.
- The contact form needs its fields. Unknown routes show the 404 page. The mobile menu opens, closes and navigates.
- **The brief prints on one A4 page** from the Contact button (checked as a rendered PDF).
- Résumé viewer on desktop, iPhone 13 and Pixel 7: every trigger opens it; focus moves in and returns on close; Esc, the close button, the backdrop and Back all close it; zoom keeps the middle of the view in place; no sideways scroll on phones; without JavaScript all triggers link to the PDF.
- No page errors or console errors on any route.

**Layout**

- No horizontal overflow on any route at 320, 360, 390, 414, 600, 768, 900, 1024, 1280, 1440 or 1920 px.
- Hero measured on 1280 × 720, 1366 × 768 and 1440 × 900: the CTAs and profile links are above the fold on all three.

**Code**

- `npm run check` (typecheck, lint and build) is clean.
- JS is 25 KB (app) + 45 KB (React vendor) gzipped, at the 70 KB budget. CSS is 11.6 KB gzipped. The résumé images (130–350 KB) load only on demand.

## 6. Evaluation

### 6a. Out of 100 per category

"Before" is v2, the site as it was before this redesign. v3.1 is the state at the start of the v4 review.

| Category | Before (v2) | v3.1 | **v4** | Why v4 scores what it does |
|---|:-:|:-:|:-:|---|
| First impression | 62 | 86 | **91** | Name, role, story, a live product and every next step fit on one laptop screen. Distinctive without being loud |
| UI/UX quality | 66 | 89 | **91** | Consistent components and states, a résumé that never leaves the page, Back/Esc/focus handled everywhere, and less repetition |
| Visual originality | 60 | 84 | **85** | The monograph system (§ sections, figure plates) is his own. Editorial-serif portfolios do exist as a genre, which caps this |
| Professional branding | 50 | 85 | **90** | One identity ("Software & AI engineer") on every surface: page title, share card, footer, printed brief; the monogram; a consistent voice |
| Technical credibility | 52 | 82 | **85** | A production assistant on a university site, architecture and decisions in Engineer view, and a site that itself passes CSP, axe and Lighthouse. Held back by no public SRU Buddy code and no outcome figures |
| Recruiter appeal | 58 | 88 | **92** | Value in 10 seconds; résumé, email, GitHub and LinkedIn within one click from the first screen; each project scannable |
| Content and storytelling | 45 | 85 | **89** | One story told once: problem → what he built → how he checked it, on every project. Three projects still have diagrams instead of screenshots |
| Performance | 93 | 92 | **93** | Lighthouse 95–100 on every page, CLS ≈ 0, 70 KB JS. The intro keeps mobile home at 95 |
| Accessibility | 82 | 94 | **96** | axe 0 across 56 runs, keyboard and reduced motion verified, WCAG 2.2 target sizes, accessibility tree reviewed and fixed. A pass with a real screen reader is still worth doing |
| **Overall hiring potential** | 55 | 84 | **88** | The site no longer costs him anything. The remaining gap is evidence only he can add (§6c) |

### 6b. Weighted scorecard

Weighted points, in the same units as the baseline in [AUDIT_AND_PLAN.md §10](AUDIT_AND_PLAN.md).

| Category (weight) | v1 | v2 | v3 | v3.1 | **v4** |
|---|:-:|:-:|:-:|:-:|:-:|
| First impression (15) | 6 | 10.5 | 13.5 | 13.75 | **14** |
| Visual originality (15) | 3 | 9.75 | 12.75 | 12.75 | **12.75** |
| Recruiter appeal (15) | 6 | 9 | 12.75 | 13.5 | **14** |
| UI/UX quality (10) | 4 | 7 | 9 | 9.25 | **9.25** |
| Project storytelling (10) | 3 | 4 | 8.5 | 8.5 | **9** |
| Technical credibility (10) | 3 | 5.5 | 8.5 | 8.5 | **8.75** |
| Mobile (5) | 2.5 | 3.5 | 4.5 | 4.75 | **4.75** |
| Performance (5) | 4 | 4.75 | 4.5 | 4.5 | **4.5** |
| Accessibility (5) | 4.25 | 4.5 | 4.75 | 4.75 | **4.75** |
| Personal branding (5) | 1.5 | 2.5 | 4.25 | 4.5 | **4.75** |
| Navigation & contact (5) | 3 | 4 | 4.75 | 5 | **5** |
| **Total (100)** | **≈ 41** | **≈ 65** | **≈ 88** | **≈ 90** | **≈ 92** |

### 6c. Verdict

**Shortlist**, for entry-level and new-graduate AI/ML and software engineering roles.

A hiring manager sees, within a minute:

- a candidate who found a real problem and shipped the fix into production on a university website;
- who led a large student club and built its platform;
- who places in hackathons;
- who explains his work clearly and without inflation.

The portfolio itself is now an argument for him: it is fast, accessible, secure, and honest about what is shown versus illustrated.

**What stands between this and Strong Shortlist is evidence, not design.** None of it can be invented:

1. **One outcome signal for SRU Buddy that he is comfortable publishing.** For example: a short quote from the university or Kakatiya Solutions, a usage figure he is allowed to share, or a 20-second recording of a real conversation.
2. **Real screenshots** of CampusOS, the Club platform and UniSyntx, to replace the diagrams as each case study's Fig. 2.
3. **Code a reviewer can open.** The CampusOS repository is private, no UniSyntx repository was found, and the Club platform links to project notes on his GitHub profile, so only the smaller "Also built" projects link to code. One public, well-documented repository for a flagship project would carry a lot of weight with engineers.
4. **Confirmed decision records** on each case study, and a status for CampusOS.

**Persona notes**

- **Recruiter:** finds role, degree, graduation date, availability, résumé, GitHub, LinkedIn and a live product without scrolling on a laptop, and reads the résumé without leaving the page.
- **Hiring manager:** "problems I've seen up close" reads as initiative without overclaiming. Each project answers problem, contribution and validation at a glance. Would ask for one outcome signal.
- **Senior engineer:** Engineer view and the decision records are the right depth. Would ask for code or a demo video.
- **Designer:** cohesive, restrained system; the figures are the strongest element.
- **Accessibility specialist:** passes automated checks; reduced motion, focus order and the text fallback for the figure are handled.
- **Mobile visitor:** everything is available; the résumé works as a full-screen sheet; key facts now come before the figure.

## 7. Assumptions to confirm

| # | Assumption | Where |
|---|---|---|
| 1 | Open to "AI/ML and software engineering roles" | Hero, printed brief, Contact (`src/content/profile.ts` → `seeking`) |
| 2 | **"Software & AI engineer"** as the headline identity | `src/content/profile.ts` → `headline` (hero, title, share card, footer, brief) |
| 3 | "Applicants kept asking the same questions" as the SRU Buddy origin, and the wording of the problem lines for the other projects | Hero and Work (`src/pages/Home.tsx`) |
| 4 | Decision-record rationales (drafted from the stack and résumé) | Engineer view on each case study (`src/content/work.tsx`) |
| 5 | CampusOS: no status or link shown (the repository is private) | `src/content/work.tsx` |
| 6 | Phone number shown publicly on the printed brief and Contact | `src/content/profile.ts` |
| 7 | Canonical domain `https://www.mahesh06.in` (override with `VITE_PUBLIC_SITE_URL`) | `scripts/build.mjs` |
| 8 | "Final-year" for the 2026–27 academic year | Printed brief, meta |
| 9 | The site's copy of the résumé no longer shows the SRU Buddy pass rates (see §1a). If Mahesh sends the résumé elsewhere, his own copy still has them | `public/Resume_Mahesh.pdf` |

## 8. Limitations

- The live SRU page refuses automated browsers, and the club site could not be reached at all (see §1a), so links to them were checked by URL only.
- Lighthouse ran against a local preview, not the production host. Expect small differences from CDN and HTTP/2 behaviour.
- **GitHub Pages cannot send HTTP headers.** There, the page's own CSP still applies, but clickjacking protection (`frame-ancestors`, `X-Frame-Options`) and the other headers only take effect on Vercel or Netlify.
- The CSP allows inline styles (`'unsafe-inline'` for `style-src`), which React's style attributes need. Scripts are strictly limited.
- The screen-reader review was done on the accessibility tree, not with VoiceOver or NVDA themselves. A short pass with a real screen reader is still recommended.
- Vercel Analytics loads only when `VITE_VERCEL_ANALYTICS` is set at build time. It loads from the site's own `/_vercel/insights/` path, which the CSP already allows.
- The contact form posts to Web3Forms using the existing public access key. It was not submitted during testing, to avoid sending a real message.

## 9. Maintaining it

- **Content:** `src/content/` (`profile.ts`, `work.tsx`, `record.ts`; `resume-pages.json` is generated). The headline identity is `profile.headline`.
- **Share images:** after a content change, run `node scripts/og.mjs` (needs Playwright).
- **Résumé:** after replacing `public/Resume_Mahesh.pdf`, run `node scripts/resume.mjs` (needs Playwright and poppler) to refresh the viewer's page images and links.
- **Build:** `npm run build`, or `npm run build -- --base /sub-path/` for a sub-path. The CSP hashes are recomputed on every build; if you add an inline script to `index.html`, nothing else needs to change. A new third-party script or API needs its host added to the CSP in `scripts/build.mjs`.
