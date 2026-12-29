# Chitikeshi Mahesh · Software & AI Engineer

[Portfolio](https://www.mahesh06.in/) · [Résumé](public/Resume_Mahesh.pdf)

Three projects and a leadership story grew out of student life at SR University. Four icon pins connect the illustrated campus to the case studies and the Leadership page. The project list and About section provide the same links in text. The illustration is a representation of the work.

![Portfolio share card with the campus illustration](public/og/home.png)

| Destination | Campus landmark | What to explore |
| --- | --- | --- |
| SRU Buddy | Main building with clock tower | Follow an applicant’s scholarship question, watch a [one-minute illustrated example](public/media/sru-buddy.mp4) and inspect a workflow test. |
| CampusOS | Left classroom building | Watch a sample Monday unfold, switch electives and filter a weekly timetable. |
| UniSync | Lost-and-found kiosk | Compare two found bags, check a private detail and follow the claim through approval. |
| Leadership | Auditorium | See how the technical, design and outreach teams prepare a workshop. |

CampusOS, UniSync and Leadership open inside the portfolio. Each starts with a silent, eight-second 3D film. Select the action under the film to try the local example. The schedule, bag claim and workshop are illustrations using fictional details. They require no accounts or project services. The [UniSync matching logic](https://github.com/Mahesh-ch06/UniSync/blob/155ac89e1ab64fdfd2f1ea6bdcd89fd77ba9d917/backend/src/index.js#L951-L992) is the reference for the example.

The project films take turns playing in view. They pause off-screen and show posters until manually played when reduced motion is enabled. Each H.264 clip in `public/media/` has a matching WebP poster. Edit the descriptions and timed captions in `src/content/films.json`. Each cue pairs the start time in seconds with its text. The interactive examples in `src/components/demos/` also work if a video cannot load.

The SRU Buddy walkthrough uses a fictional applicant. Edit `src/content/walkthrough.json` to update the video and transcript. Run `node scripts/walkthrough.mjs` with Playwright Chromium and ffmpeg with libx264 installed to regenerate the MP4 and poster. Both are checked in. The normal build needs neither video tooling nor live student data.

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

The browser suite serves the local build. It covers all five pages at nine widths, scans with axe, exercises the three examples, leadership page and legacy redirects, tests keyboard controls, history, metadata, theme, résumé and print, and checks navigation with JavaScript disabled. It intercepts contact requests and uses local responses.

### GitHub Pages paths

```sh
VITE_PUBLIC_SITE_URL=https://mahesh-ch06.github.io/my-portfolio npm run build -- --base /my-portfolio/
TEST_BASE=/my-portfolio/ npm run test:browser
```

Run `npm run build` again for a root deployment. GitHub Pages takes the base path and published URL from its workflow. The Vercel and Netlify configurations build the root site. Set `VITE_PUBLIC_SITE_URL` to the full canonical URL including any base path. The default is `https://www.mahesh06.in`. Vercel Analytics is enabled when the build runs with `VERCEL=1`.

## Editing the portfolio

| Source | Responsibility |
| --- | --- |
| `src/content/profile.ts` | Name, email, university, CGPA, graduation, internship and club |
| `src/content/record.ts` | Timeline and competition results |
| `src/content/work.tsx` | Case-study copy, roles, stacks, links and additional projects |
| `src/components/ProjectMap.tsx` and `src/styles/home.css` | Illustrated landmarks, link positions and touch areas |
| `src/components/ProjectDemo.tsx` | Local examples with sample data |
| `src/lib/meta.ts` | Canonicals, sharing tags and structured data |
| `scripts/build.mjs` | Static HTML, content policy, site map and robots file |

The site uses React, TypeScript and Vite, self-hosted fonts and CSS. The campus is an original AI-generated illustration served in two WebP sizes. Use the same 4∶3 composition for replacement artwork or update every landmark and hit area. Font licences live in `public/licenses/`.

After replacing the public one-page résumé, run `node scripts/resume.mjs` with Chromium and Poppler installed. Confirm the regenerated viewer images and six links. Run `node scripts/og.mjs` after changes to the brand or project summaries. Rerun the build and tests after regenerating assets.

The contact form uses Web3Forms after React loads. A direct email link is always available. The command menu opens with Ctrl+K, Cmd+K or /. The project list and case studies have a Recruiter/Engineer switch, and `?view=engineer` opens the technical view. The one-page print brief is available from Contact or the command menu.

The [older redesign notes](docs/redesign/REPORT.md) describe earlier versions and their measurements.
