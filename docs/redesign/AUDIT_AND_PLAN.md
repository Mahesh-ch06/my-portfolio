# Portfolio Redesign: Audit & Plan

**Status:** Audit done. The plan is waiting for your approval and the answers in §12.
**Branch:** `claude/jolly-ptolemy-oo25rv`
**Sources:** the codebase, both versions in git history, your final résumé (.docx and the PDF in `public/`), Lighthouse runs, and screenshots in `docs/redesign/before/`.

---

## 0. Summary

- **v1 (Dec 2025, commit `e11e930`)** looks like an AI-generated template: purple/blue gradient headline, glass cards, a dark "ops deck" and a blank gap of about 1,500px under the hero. It also makes claims that conflict with your résumé ("2+ years experience", GPA 9.0). Nothing visual is worth keeping. Some content may be (see §1.5).
- **v2 (current, ChatGPT, commit `fc03541`)** is technically clean: Lighthouse **99/100/100/100** on mobile, about 57 KB of gzipped JS, no console errors. It is also tasteful and restrained. But it is a **résumé turned into HTML, not a case for hiring you**. Your strongest evidence is either missing or hidden behind clicks. Projects get a modal of four paragraphs. The look (cream paper, Instrument Serif with an italic accent, mono kickers) has become a common "tasteful portfolio" style, so it does not make you memorable.
- **Your real competitive advantage is not on the screen yet.** You built an agentic AI system that (per your résumé link) runs **on SR University's official website**, and you **stress-tested it with 4,000 simulated student conversations over four evaluation rounds**. Most graduates build chatbots. Very few deploy one to real users and test it like an engineer. The new site should be built around that.
- **Decision (your call, 3 Dec):** the pass-rate percentages (79.4% → 88.5%) will **not** appear anywhere on the site. Out of context, "88.5%" reads to a recruiter as "wrong 1 time in 9". The story becomes *deployment + testing method* instead of a score. (The numbers are still in your résumé PDF. See §12, Q10.)
- **Recommendation:** an editorial "engineering monograph" design (Direction B, §4), with three signature features:
  1. a site-wide **Recruiter brief ⇄ Engineer's notes** reading-depth switch;
  2. an interactive **SRU Buddy request trace**;
  3. **evidence footnotes** on every claim.
- **The "hello" intro stays exactly as it is**: same path, timing, "I'm Mahesh.." line, skip button, once per session, and reduced-motion behaviour.

---

## 1. Audit

### 1.1 Versions compared

| | v1: Dec 2025 (`e11e930`) | v2: current (`fc03541`) |
|---|---|---|
| Look | Purple/blue gradient text, glass cards, dark navy sections, letter-spaced caps everywhere | Cream paper, forest green, Instrument Serif headlines, mono labels |
| Hero message | "I architect reliable web systems with academic rigor and startup speed." Generic, and about web rather than AI. | "I build AI for student life." Clear, but narrows you to ed-tech. |
| Hero proof | "2+ Years experience", "Open to internships" cards. Inflated and unverifiable. | SRU Buddy 88.5% gauge with a Baseline/Final toggle. Well executed, but it puts a number that needs context in the hero (dropped, see §0). |
| Projects | Carousel (CodeVerse, Club, CampusConnect) | 4 cases in a list → short modal; 8 more in a collapsed list |
| Achievements | Large "Achievements board" with logos | Hidden inside a collapsed `<details>` |
| Lighthouse (mobile) | Perf 92 · A11y 100 · BP 96 · SEO 92 · LCP 3.2s | Perf 99 · A11y 100 · BP 100 · SEO 100 · LCP 1.6s |
| CSS / JS (gzip) | 16.5 KB CSS / ~75 KB JS | 5.3 KB CSS / ~57 KB JS |
| Defects | ~1,500px blank gap below hero, 404 console error, missing robots.txt, contrast failures | Body font never loads (see 1.4), label/name mismatch |
| Keep? | No visuals. Possibly some facts (§1.5). | Keep the engineering hygiene, the hello intro, the evaluation-instrument idea, and the Web3Forms contact form. |

Screenshots: `docs/redesign/before/v1-dec2025-desktop-fold.jpg`, `v2-current-desktop-fold.jpg`, `v2-current-mobile-fold.jpg`, `v2-current-desktop-full.jpg`, `v1-dec2025-desktop-full.jpg`, `hello-intro.jpg`.

### 1.2 Your profile: the raw material (résumé only, nothing invented)

| Signal | Fact | Strength |
|---|---|---|
| Production AI | SRU Buddy, an agentic admissions assistant (LangChain, LangGraph, vector-DB RAG over official documents). Linked as "Official SRU Site" → `sru.edu.in/sru-buddy-widget` | ★★★★★ The differentiator |
| Evaluation discipline | 4 evaluation rounds × 1,000 simulated students, improving each round. *Percentages deliberately not shown on the site.* | ★★★★★ Rare for a graduate |
| Scope | Eligibility checks, scholarship and fee estimation, session context, counsellor-callback workflow | ★★★★ Real agent tooling, not just Q&A |
| Experience | AI/ML Intern, Kakatiya Solutions, Jul 2026 – present | ★★★★ |
| Leadership | President, SR University AI & ML Club, 2025–26. Technical, design and outreach teams; 1,500+ students; 6+ events | ★★★★ |
| Full-stack range | Club platform (Next.js, Express, Supabase Postgres + RLS) replacing spreadsheets; UniSyntx (React Native, Firebase Auth, RBAC, MongoDB) | ★★★ |
| Competitions | BNP Paribas Innoversité 2026 finalist (24h, Bengaluru); Anveshan 2024–25 zonal runner-up → international round; AWS GenAI Hackathon SRU round winner (2025) | ★★★★ |
| Academics / credentials | B.Tech CSE (AI & ML), CGPA 8.75, May 2027; Azure AI-900; 100+ LeetCode problems | ★★★ |

### 1.3 What a recruiter experiences today (v2)

| Window | What they get | Gap |
|---|---|---|
| 0–3s | Black "hello" intro (about 1.9s), then a clean editorial page | Looks professional. Doesn't look *distinctive*: similar to many 2025-era designer portfolios. |
| 3–10s | "I build AI for student life", Kakatiya intern, 88.5% gauge (a number that invites "why not higher?") | Doesn't say what role you want or when you graduate. Doesn't say SRU Buddy is live on the official university site. "Student life" reads as a niche, not as an AI-engineering capability. |
| 10–60s | A strip of 3 facts, a project list, a short preview, "Read the case study" modal | The hackathon results, AI-900 and leadership detail are **hidden in collapsed panels**. No architecture, decisions, screenshots or challenges. No shareable case-study URLs, so a recruiter can't forward "look at this" to a hiring manager. |

### 1.4 Findings, by severity

**Critical: content and positioning**
1. **Live deployment on the official university website is never mentioned.** It's your strongest credibility signal and it's on your résumé.
2. **Case studies are shallow and hidden.** Each is a modal with ~4 short paragraphs. Engineers find no architecture, decisions, trade-offs, testing method or visuals. Recruiters find no outcome summary.
3. **Achievements are collapsed by default.** Three competition results are invisible unless someone clicks "Awards & hackathons".
4. **No role target or availability anywhere.** A recruiter can't tell whether you want an internship, a new-grad role, or when.
5. **The SRU Buddy "Source code" link points to someone else's repository** (`github.com/Nikhil18N/University-AI`) with no explanation. A hiring manager will ask whose work it is. This needs a clear, honest contribution statement.
6. **CampusOS (which you want as a flagship) has no link, no screenshot, and isn't on your résumé.** Right now it can't be verified.

**High: design and UX**
7. The visual identity is tasteful but generic in 2026: paper + Instrument Serif italic + mono kicker is a recognisable trope. The "m." monogram is anonymous.
8. **The body font never loads.** CSS asks for `Inter` and `Roboto Mono`, but neither is bundled or linked, so text renders in Arial/Helvetica/Consolas depending on the OS. Typography is inconsistent across machines.
9. **The "Ask about Mahesh" chatbot is a keyword matcher that looks like an AI assistant.** On an AI engineer's portfolio, a fake AI is a credibility risk. It's also buried in the footer.
10. The skills section is a wall of text with no link to where each skill was used. The "More projects" list mixes strong items with filler (Diary app, Code Auto Typer).
11. **Only one real product image exists** (the SRU Buddy widget). The `public/` images are "Coming soon" placeholders and vendor logos (Cisco, AWS, HackerRank, Google) referenced only by dead code.

**Medium: engineering hygiene**
12. **14 unused components** (`Hero`, `HeroOptimized`, `AlternativeHero`, `Blog` at 821 lines, `About`, `Certifications`, `Experience`, `Footer`, `Header`, `Skills`, `ResumeViewer`, `PerformanceMonitor`, `ui/*`) plus `Hero_backup.tsx.bak`.
13. **`src/data/portfolioData.js` contains stale facts that contradict the résumé**: phone `9100234527`, GPA 9.0, "2+ years" experience. It's dead code, but it's a liability if anything imports it again.
14. **Unused dependencies:** `framer-motion`, `@radix-ui/react-slot`, `class-variance-authority`, `clsx`, `tailwind-merge`, Tailwind/PostCSS (configured but unused), and an npm package literally called `git`.
15. Four deployment configs: GitHub Pages workflow, `vercel.json`, `netlify.toml`, `_redirects`. Canonical URL defaults to `www.mahesh06.in`. The old site used `mahesh06.me`.
16. Single-page app with no routes, so case studies can't have their own titles, OG previews or indexable URLs.

**Already good (must not regress)**
- Lighthouse 99–100 everywhere, CLS ≈ 0.006, no console errors.
- Skip link, focus-visible styles, native `<dialog>`, reduced-motion respect, theme persistence that follows system preference.
- Web3Forms contact form with sent/error states. Vercel Analytics is conditional.

### 1.5 Facts that need your decision (not on the final résumé)

v1's data file has claims your final résumé leaves out. I won't publish any of them without your confirmation:
- Academic Excellence Award (semester topper) 2024–25 and 2025–26
- Anveshan details: zonal at M. S. Ramaiah University (Bengaluru); international round at Chitkara University (Punjab)
- CodeXccelerate national 72-hour hackathon (participant)
- Certifications: AWS Academy Cloud Foundations, Cisco Networking, HackerRank Java (Intermediate) / Python (Basic), Saylor OS & Networks
- CampusConnect (founder) and CodeVerse Studio (freelance web studio)
- **Conflicts resolved in favour of the résumé:** CGPA 8.75 (not 9.0), phone +91 7013295712 (not 9100234527). No "years of experience" claim.

---

## 2. Positioning

**Where you stand:** most AI/ML graduates show notebooks, tutorial clones and a chatbot. You can show:

1. **Shipped:** an agentic system in front of real applicants on an official university site.
2. **Measured:** a repeatable evaluation loop (4,000 simulated students) and a quantified improvement.
3. **Full-stack:** you can build the product around the model (Next.js/Node/Postgres/React Native).
4. **Trusted to lead:** president of a 1,500+ student technical club, and you built its platform.
5. **Tested under pressure:** three competition results, including a national finalist place.

**Positioning statement (internal):**
> An AI engineer who ships agentic systems to real users, and measures whether they work.

**Hero headline candidates** (final choice during build; my favourite first):
1. ~~**"Agentic AI, shipped — not just demoed."**~~ *Superseded on Mahesh's feedback: too promotional, and it framed a temporary internship as his identity. The built site leads with **"I build software for problems I've seen up close."**, a short story with the internship told inside the SRU Buddy part. See [REPORT.md §3](REPORT.md).*
2. "I build AI for the real world, and test it before it gets there."
3. "From prototype to production AI."

(Dropped: "I build AI that has to be right". Without the accuracy number it invites the question "how right?")

**Supporting line (draft, every fact from your résumé):**
> I'm Chitikeshi Mahesh, an AI/ML intern at Kakatiya Solutions and a final-year CSE (AI & ML) student at SR University. I developed SRU Buddy, the agentic admissions assistant on SR University's official site, and tested it against 4,000 simulated student conversations before it reached real applicants.

---

## 3. Reference analysis (what to learn, what not to copy)

| Reference | Lesson to take | Trap to avoid |
|---|---|---|
| Apple product pages | One idea per viewport; product imagery carries the story; very tight typographic rhythm | Scroll-jacking and heavy video |
| Linear | Precise type scale, restrained colour, one accent used with meaning, micro-interactions that confirm actions | Dark gradient "glow" hero, now a cliché |
| Vercel / Geist | Engineering-grade diagrams, mono for data, grids as structure | Copying its black/white identity or fonts |
| Stripe Press / Increment | Editorial long-form, figures with captions, footnotes: credibility through *documentation* | Too literary for a 10-second scan |
| Engineering blogs (Stripe, Figma, Discord) | Case-study structure: problem → constraints → decision → result | Long walls of text without summaries |
| Top developer portfolios (Brittany Chiang, Rauno Freiberg, Paco Coursey, Emil Kowalski) | A personal signature interaction; restraint; craft visible in details | Their exact layouts. Most are designer-engineer portfolios, not evidence-led. |
| Recruiter workflow (ATS screening) | They skim for role fit, dates, impact numbers, verifiability, and a one-click résumé | Hiding facts behind interactions |

This comes from my working knowledge of these sites, not a fresh browse (this container's network blocks most external hosts).

---

## 4. Three design directions

### A. "Instrument Panel" (evolve the current gauge)
The site as a lab instrument. Every section is a dark "plate" with readouts, gauges and telemetry; projects are cards of metrics.
- **For:** continuity with v2; data-forward; visually striking.
- **Against:** only SRU Buddy has real metrics, so the format would tempt invented numbers for the other projects. Turns into dashboard décor. Weak for storytelling and leadership.

### B. "Engineering Monograph" (evidence-first editorial) ✅ **Selected**
The site reads like a beautifully typeset technical document: numbered sections (§01…), figures with captions ("Fig. 2: SRU Buddy request lifecycle"), marginal notes, hairline rules, and **footnoted evidence**. A global reading-depth switch shows either the recruiter summary or the engineer's notes.
- **For:** fits your story (rigour, evaluation, proof). Gives recruiters and engineers separate layers on the same page. Originality comes from composition and typography rather than effects. Ages well. Cheap to maintain because content is structured data.
- **Against:** must not feel academic or slow. Mitigated by a strong hero, aggressive summaries and a 60-second brief.

### C. "Agent Trace" (the site as an execution graph)
Navigation is a node graph. Scrolling "executes" your career like a LangGraph run, with timeline nodes, tool calls and state.
- **For:** very memorable, AI-native, unmistakably yours.
- **Against:** novelty beats usability. Disorients recruiters, is hard to make excellent on mobile, and is heavy to maintain. Risks gimmick.

### Scoring (1–5, weighted by your scorecard's priorities)

| Criterion | A | **B** | C |
|---|:-:|:-:|:-:|
| Originality | 3 | **4** | 5 |
| Recruiter appeal (fast scan) | 3 | **5** | 2 |
| Engineering credibility | 4 | **5** | 4 |
| Usability (desktop + mobile) | 4 | **5** | 2 |
| Honesty risk (pressure to invent) | 2 | **5** | 4 |
| Feasibility / performance | 4 | **5** | 2 |
| Maintainability | 3 | **5** | 2 |
| **Total** | 23 | **34** | 21 |

**Decision:** Direction **B** as the system, with **C's trace as the signature module inside SRU Buddy** (where it is true and useful) and the **request trace promoted to "Figure 1" in the hero**. It shows *how SRU Buddy thinks* instead of a score. A's gauge is retired.

---

## 5. Design system (Direction B)

**Concept: "Shown, not claimed."** Every claim sits next to its evidence.

**Colour**: ink on warm paper, plus one signal colour that means *evidence / action*:
| Token | Light | Dark | Use |
|---|---|---|---|
| `paper` | `#F4F2EC` | `#0F110E` | Background |
| `ink` | `#131511` | `#ECE9DF` | Primary text |
| `graphite` | `#565951` | `#A9ABA1` | Secondary text (AA checked) |
| `rule` | `#D7D3C8` | `#2C2F29` | Hairlines, grid |
| `wash` | `#EAE7DE` | `#181B16` | Figure plates |
| `signal` | `#C2410C` (vermilion) | `#FF8A57` | Links, evidence markers, focus, primary CTA. Used sparingly. |
| `pass` | `#1F5C43` | `#8FD0A6` | Data only (evaluation "pass", live status) |

No gradients, no glass, no glows. Vermilion recalls a proofreader's or engineer's annotation mark ("reviewed"), and it moves you away from the green/purple that dominates portfolios. Every pair is verified ≥ 4.5:1 for text and ≥ 3:1 for UI.

**Typography** (all open licence, self-hosted Latin subsets, preloaded, size-adjusted fallbacks so nothing shifts):
- **Display:** *Newsreader* (optical sizes). Editorial serif for headlines and case-study titles.
- **Text / UI:** *IBM Plex Sans*. Technical, highly legible, and not the default Inter look.
- **Data / labels / figures:** *IBM Plex Mono*.
- Scale: fluid `clamp()` steps at a 1.25 ratio; body 17–18px with 1.6 line height; headline tracking −0.02 to −0.035em; max line length 68ch.

**Layout:** 12-column grid plus a **margin column** on desktop for section numbers, figure labels and engineer's notes. On mobile the margin collapses into inline notes. 8-pt spacing scale. Radius 2px (controls) / 6px (figures). No pill-shaped cards.

**Signature mark:** a monogram drawn with the same continuous pen stroke as the "hello" intro, so the intro, header and favicon feel like one identity. The intro itself stays unchanged.

**Iconography:** Lucide at 1.5 stroke, 16/20px only. Custom SVG for diagrams. No tech-logo walls.

**Motion language:** functional only. 120ms (hover), 200ms (UI), 420ms (reveal/route). Easing `cubic-bezier(.2,.7,.2,1)`. Reveals play once. Route changes use the View Transitions API where supported. `prefers-reduced-motion` turns off all transforms.

**Components:** `Section` (numbered) · `Figure` (number, caption, source) · `MarginNote` · `Claim` + `Footnote` (evidence popover) · `EvidenceChip` (Live · Official site · Certificate · Résumé · Source) · `CaseSpread` · `DecisionRecord` (decision → options → why) · `Timeline` · `CommandPalette` · `DepthSwitch` · `Button` (primary/secondary/text) · `Tag`.

**States:** hover, focus-visible (2px signal outline, offset 3px), active, disabled, loading, sent/error for the form, empty states for filters. Touch targets ≥ 44px.

---

## 6. Information architecture

### Home (`/`)
| § | Section | Job | Attention window |
|---|---|---|---|
| 00 | **Hero** | Name, positioning, role target and grad date, credibility row (Live on sru.edu.in · AI/ML Intern @ Kakatiya · Club President · CGPA 8.75), CTAs: *Read SRU Buddy case study* · *Résumé (PDF)* · *Copy email*. Figure 1: compact SRU Buddy request trace (no percentages) | 3s / 10s |
| 01 | **The 60-second brief** | One-screen candidate summary: Now · Shipped · Led · Won · Looking for · Contact. Prints as a clean one-pager. | 10–60s |
| 02 | **Selected work** | Two flagship spreads (SRU Buddy, CampusOS) with real visuals, then Club Platform and UniSyntx, then a curated "Also built" list (3–4 items) | 60s |
| 03 | **Trajectory** | A timeline (2023 → May 2027) linking study, hackathons, leadership, internship and shipping | 60s+ |
| 04 | **Leadership** | Club presidency: teams, scale, events, the platform you built for it | 60s+ |
| 05 | **Evidence** | Awards and certifications, each with a verification chip/link. Nothing collapsed. | 60s+ |
| 06 | **Toolkit** | Skills grouped by *where used* (production / projects / foundations). Each skill links to the project that proves it. | Engineers |
| 07 | **Contact** | Copy email, LinkedIn, GitHub, résumé, phone, form (Web3Forms kept) | Any time |

### Case-study routes (shareable, prerendered, each with its own OG preview)
`/work/sru-buddy` · `/work/campusos` · `/work/club-platform` · `/work/unisyntx`

### Persistent
Sticky header with **Résumé** always one click away; ⌘K palette; theme toggle; depth switch.

---

## 7. Signature experiences (chosen because they help, not because they impress)

1. **Reading-depth switch: "Recruiter brief ⇄ Engineer's notes"** *(primary signature)*. One control in the header changes density site-wide. Brief mode shows outcome summaries; Engineer mode reveals marginal notes, architecture, decision records and trade-offs. The choice is stored in the URL (`?depth=engineer`), so a recruiter can forward the engineering view to a hiring manager. It serves both audiences without making either do extra work.
2. **SRU Buddy request trace** (interactive Figure). Choose a sample applicant question ("Am I eligible for B.Tech CSE with 85%?", "What's my scholarship?") and watch it move through the workflow you described: retrieve official documents → session context → eligibility check → fee/scholarship estimate → answer or counsellor callback. Clearly labelled *"illustrative walk-through of the workflow; not live data"*. Keyboard-operable, static under reduced motion.
3. **Evidence footnotes.** Claims in the prose carry small superscript markers. Activating one opens a popover with the source: official site, live demo, certificate, or résumé line. This answers "can I verify this?" in place.
4. **⌘K command palette** (with a visible "Quick actions" button on touch). Download résumé, copy email, open SRU Buddy live, jump to any case study, switch theme or depth. It **replaces the fake keyword chatbot**.
5. **Printable brief.** The 60-second brief has a print stylesheet that produces a tidy one-page candidate sheet.

**Rejected on purpose:** an "AI chatbot about me" (fake ones hurt credibility; a real one needs a backend, an API key and cost control), 3D/WebGL heroes, typing effects, skill bars, logo marquees, custom cursors, scroll-jacking.

---

## 8. Case-study template

Each flagship study follows a template, but each project gets its own visual personality: SRU Buddy uses the trace and evaluation figures; CampusOS a schedule/timetable motif; Club Platform a data-flow plus RLS diagram; UniSyntx a matching/claim state machine.

1. **Header:** name, one-line value, my role, timeline, team size, stack, status (Live / Prototype), links
2. **TL;DR (brief mode):** problem, what I did, result, in about 3 lines
3. **Context and users**
4. **Problem and constraints**
5. **My role.** Explicit: what *I* did vs. the team.
6. **Approach / process**
7. **Architecture** (Figure, interactive for SRU Buddy)
8. **Key decisions:** decision records (options considered → choice → why)
9. **Challenges and how I solved them**
10. **Testing and validation**
11. **Results:** verified only, each with its evidence
12. **What I'd do next / what I learned**
13. **Gallery:** real screenshots with captions

Sections 7–9 and 12 need input from you (see §12). I won't fill them with guesses.

---

## 9. Engineering plan

- **Stack:** keep Vite + React 18 + TypeScript (already fast). No new framework.
- **Cleanup:** delete the 14 dead components, the `.bak` file, `portfolioData.js` and its types, unused images, and unused dependencies (`framer-motion`, Radix slot, CVA, clsx, tailwind-merge, Tailwind/PostCSS/autoprefixer, `git`).
- **Content layer:** typed `src/content/` as the single source of truth (profile, projects, evidence, timeline). It feeds the pages, the palette, JSON-LD, sitemap and print brief.
- **Routing + prerender:** a tiny history router (no dependency), plus a build step that prerenders every route to static HTML with `react-dom/server`, followed by hydration. Results: real HTML for crawlers and link previews, per-route titles/OG tags, and no 404s on GitHub Pages deep links.
- **Fonts:** self-hosted woff2 subsets, preload for above-the-fold faces, metric-matched fallbacks (CLS ≈ 0).
- **Images:** real screenshots converted to AVIF/WebP at several widths with explicit dimensions and lazy loading below the fold. `sharp` as a build-time dev dependency only.
- **SEO:** per-route meta; JSON-LD `Person`, `EducationalOccupationalCredential` and `CreativeWork`/`SoftwareApplication` per project; `sitemap.xml`; designed 1200×630 OG image per page.
- **Accessibility (WCAG 2.2 AA):** contrast-verified tokens; focus-visible everywhere; focus never hidden by the sticky header (2.4.11); targets ≥ 24px, aiming for 44px (2.5.8); `<dialog>` focus management; footnotes and trace usable by keyboard and screen reader; reduced motion respected; skip link; semantic landmarks.
- **Keep working:** the hello intro (unchanged), Web3Forms contact form, theme persistence, conditional Vercel Analytics, GitHub Pages workflow.
- **Performance budget:** JS ≤ 70 KB gzip on the home route; LCP < 1.8s on mobile (Lighthouse); CLS < 0.02; Lighthouse ≥ 95 in every category, mobile and desktop.

---

## 10. Validation plan

- **Automated:** `tsc` + ESLint; Playwright screenshots at 360 / 390 / 768 / 1024 / 1280 / 1440 / 1920 px plus mobile landscape, in both themes; horizontal-overflow checks; axe-core on every route; Lighthouse (mobile + desktop) on every route; internal and external link check; console-error check; keyboard-only walkthrough script.
- **Persona reviews,** each with screenshot evidence: Principal UI/UX designer, FAANG technical recruiter (timed 10s/60s scans), engineering hiring manager, senior frontend engineer, accessibility specialist, first-time desktop visitor, first-time mobile visitor.
- **Scorecard:** your weighted rubric. I'll iterate until the honest score is ≥ 95, or report exactly what blocks it.

**Honest baseline scores** (same rubric):

| Category (weight) | v1 Dec 2025 | v2 current |
|---|:-:|:-:|
| First impression (15) | 6 | 10.5 |
| Visual originality (15) | 3 | 9.75 |
| Recruiter appeal (15) | 6 | 9 |
| UI/UX quality (10) | 4 | 7 |
| Project storytelling (10) | 3 | 4 |
| Technical credibility (10) | 3 | 5.5 |
| Mobile (5) | 2.5 | 3.5 |
| Performance (5) | 4 | 4.75 |
| Accessibility (5) | 4.25 | 4.5 |
| Personal branding (5) | 1.5 | 2.5 |
| Navigation & contact (5) | 3 | 4 |
| **Total (100)** | **≈ 41** | **≈ 65** |

---

## 11. Execution phases

1. **Foundation:** cleanup, content layer, tokens, fonts, router + prerender, CI checks.
2. **Home:** hero (+ Figure 1), 60-second brief, work index, trajectory, leadership, evidence, toolkit, contact.
3. **Case studies:** SRU Buddy (with trace), CampusOS, Club Platform, UniSyntx.
4. **Signature layer:** depth switch, evidence footnotes, ⌘K palette, print brief, OG images.
5. **QA loop:** multi-viewport screenshots, axe, Lighthouse, links, keyboard, persona reviews, scorecard. Fix and repeat.
6. **Final report:** design decisions, before/after screenshots, test results, remaining limitations.

---

## 12. What I need from you

Without these I'll ship honest placeholders (clearly marked) rather than invent anything.

**Essential**
1. **Target role and timing.** For example: "AI/ML or software engineering internships, 2027" or "new-grad roles from June 2027". Any locations or remote preference?
2. **SRU Buddy: your role.** Solo or team? Who is `Nikhil18N`, and is that repository OK to link? What can be shown publicly from internship work (architecture, prompts, evaluation method)? Is the widget still live at `sru.edu.in/sru-buddy-widget`?
3. **SRU Buddy: depth.** Which LLM and vector DB? How were the simulated students generated, and what counted as a "pass"? What were the top 2–3 problems you found and fixed across the four rounds? I'll tell this as a *method* story ("found X, changed Y"), with no percentages. Even rough bullet notes are enough; I'll shape them.
4. **CampusOS.** Solo or team, status (live, beta, prototype), link and/or repository, users if any, and your role. It isn't on your résumé. Should it be a flagship?
5. **Screenshots.** Real screens of SRU Buddy, CampusOS, the Club site and UniSyntx. Either upload them, or let me allow these hosts in this cloud environment (you'll get an approval prompt) so I can capture them myself: `sru.edu.in`, `university-ai-companion.vercel.app`, `www.sruaiml.club`, `campuscart-murex.vercel.app`.
6. **Older claims (§1.5).** Include the Academic Excellence awards, Anveshan venues, CodeXccelerate, extra certifications, CampusConnect and CodeVerse Studio? Yes/no for each.

**Optional**
7. A professional headshot (adds a human touch to the brief and OG image).
8. Production domain: is `mahesh06.in` live, and hosted on GitHub Pages or Vercel? Should I remove the unused Netlify config?
9. ~~The hero headline: happy with "Agentic AI, shipped — not just demoed."?~~ Answered: no. Replaced with the story-led hero (see REPORT.md §3).
10. **Résumé PDF:** the site will no longer show 79.4% → 88.5%, but your résumé still does. Keep it there (fine: omission on the site isn't a contradiction), or send an updated PDF to swap in?
