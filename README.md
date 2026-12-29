# Chitikeshi Mahesh · Software & AI Engineer

[Portfolio](https://www.mahesh06.in/) · [Résumé](public/Resume_Mahesh.pdf)

Three projects and a leadership story grew out of student life at SR University. Four icon pins connect the illustrated campus to the case studies and the Leadership page. The project list and About section provide the same links in text. The illustration is a representation of the work.

![Portfolio share card with the campus illustration](public/og/home.png)

| Destination | Campus landmark | What to explore |
| --- | --- | --- |
| SRU Buddy | Main building with clock tower | Ask a follow-up, see how the earlier marks are reused and inspect the workflow test. |
| CampusOS | Left classroom building | Watch a sample Monday unfold, switch electives and filter a weekly timetable. |
| UniSync | Lost-and-found kiosk | Compare two found bags, check a private detail and follow the claim through approval. |
| Leadership | Auditorium | See how the technical, design and outreach teams prepare a workshop. |

Each project has its own section with a working example. The same component is available in its case study. The auditorium leads to the club story. All examples use fictional details and run in the browser without contacting a project or submitting a request. Only SRU Buddy offers separate external product links.

Each example advances once when visible. Previous, next and the project-specific choices stop progression so the reader can explore. Use play to resume, or replay at the end. Reduced motion starts paused. The sound switch starts off, is shared during in-app navigation and resets on a page reload. Web Audio generates brief feedback only on explicit actions. No video or audio files are downloaded.

The [UniSync matching logic](https://github.com/Mahesh-ch06/UniSync/blob/155ac89e1ab64fdfd2f1ea6bdcd89fd77ba9d917/backend/src/index.js#L951-L992) is the reference for the lost-and-found example. The illustrative SRU Buddy scholarship transcript is in `src/content/walkthrough.json`. The existing `/work/sru-buddy/#walkthrough` link opens the interactive example.

## Local development

Use Node 22 and run the following from the project root.

```sh
npm ci
npm run dev
```

`npm run check` checks TypeScript, runs ESLint and builds the prerendered site. Use `npm run preview` to open that build. For interactive checks, install Chromium once or provide an existing browser with `CHROMIUM_PATH`.

```sh
npm run check
npx playwright install chromium
npm run test:browser
```

The browser suite serves the local build. It covers all five pages at nine widths, scans with axe, exercises the four examples, sound output, muted and unavailable audio, and legacy redirects, tests keyboard controls, history, metadata, theme, résumé and print, and checks navigation with JavaScript disabled. It intercepts contact requests and uses local responses.

### GitHub Pages paths

```sh
VITE_PUBLIC_SITE_URL=https://mahesh-ch06.github.io/my-portfolio npm run build -- --base /my-portfolio/
TEST_BASE=/my-portfolio/ npm run test:browser
```

Run `npm run build` again for a root deployment. GitHub Pages takes the base path and published URL from its workflow. The Vercel and Netlify configurations build the root site. Set `VITE_PUBLIC_SITE_URL` to the full canonical URL including any base path. The default is `https://www.mahesh06.in`. Vercel Analytics is enabled when the build runs with `VERCEL=1`.

## Reader and navigation checks

Quick actions (Ctrl/⌘ K or /) search experience, projects, skills and credentials. The résumé opens with selectable text on small screens. Its PDF view uses the original one-page layout. Both views offer a printable brief. When changing the PDF, regenerate its images, compare both text orders with `pdftotext -raw` and `pdftotext -layout` and update the reader and brief.

The contact draft is held in memory during client-side navigation. Closing the form keeps a draft. Discard, successful submission or a full page reload clears it. On static hosting the visitor can copy a draft and email it directly. Only an explicit Send action on a configured host submits fields. Browser tests intercept all deliveries.

### Optional direct delivery

On Vercel, set a new server-only `WEB3FORMS_ACCESS_KEY` for the desired environment and rebuild. Never prefix it with `VITE_`. Only a boolean delivery flag goes into the site. The `/api/contact` server function accepts same-origin JSON, validates the topic and project, and forwards only approved fields. Unconfigured deployments use the email and copy options. Test the handler locally with `node --test scripts/contact.test.mjs`. All test messages are simulated.

## Editing the portfolio

| Source | Responsibility |
| --- | --- |
| `src/content/profile.ts` | Name, email, university, CGPA, graduation, internship and club |
| `src/content/record.ts` | Skills, results, credential and the date the profile was last reviewed |
| `src/content/work.tsx` | Case-study copy, roles, stacks, links and additional projects |
| `src/components/ProjectMap.tsx` and `src/styles/home.css` | Illustrated landmarks, link positions and touch areas |
| `src/components/ProjectDemo.tsx` | Routes to the interactive examples inside `src/components/demos/` |
| `src/lib/demoSound.ts` | Shared opt-in sound and local feedback effects |
| `src/components/ResumeText.tsx` and `src/components/Brief.tsx` | Readable résumé and one-page brief |
| `src/contexts/Schedule.tsx` | Monday example used by CampusOS and its weekly diagram |
| `src/lib/meta.ts` | Canonicals, sharing tags and structured data |
| `scripts/build.mjs` | Static HTML, content policy, site map and robots file |

The site uses React, TypeScript and Vite, self-hosted fonts and CSS. The campus is an original AI-generated illustration served in two WebP sizes. Use the same 4∶3 composition for replacement artwork or update every landmark and hit area. Font licences live in `public/licenses/`.

After replacing the public one-page résumé, run `node scripts/resume.mjs` with Chromium and Poppler installed. Confirm the regenerated viewer images and six links. Run `node scripts/og.mjs` after changes to the brand or project summaries. Rerun the build and tests after regenerating assets.

The contact form works after React loads. A direct email link is always available. The command menu opens with Ctrl+K, Cmd+K or /. The project list and case studies have a Recruiter/Engineer switch, and `?view=engineer` opens the technical view. The one-page print brief is available from the résumé viewer or the command menu.

The [older redesign notes](docs/redesign/REPORT.md) describe earlier versions and their measurements.
