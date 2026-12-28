# Chitikeshi Mahesh · Software & AI Engineer

[Portfolio](https://www.mahesh06.in/) · [Résumé](public/Resume_Mahesh.pdf)

Four projects grew out of student life at SR University. On the homepage, each pin on an illustrated campus opens a case study. The ordinary project list provides the same routes and includes four short examples that run locally. The illustration represents the projects and makes no claim about the actual campus layout.

![Portfolio share card with the campus illustration](public/og/home.png)

| Project | Campus landmark | What to explore |
| --- | --- | --- |
| SRU Buddy | Admissions hall | Follow a fee, eligibility or callback question through an admissions workflow. |
| CampusOS | Clock tower | Filter an example timetable to a single section. |
| AI & ML Club Platform | Auditorium | Try a sample event registration. |
| UniSyntx | Lost and found | Compare two descriptions of a missing backpack. |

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

The browser suite serves the local build. It covers all five pages at nine widths, scans with axe, exercises the four examples, tests keyboard controls, history, metadata, theme, résumé and print, and checks navigation with JavaScript disabled. It intercepts contact requests and uses local responses.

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
