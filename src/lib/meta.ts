import { education, profile } from '../content/profile'
import { findWork, work } from '../content/work'
import { matchRoute } from './router'

export interface PageMeta {
  title: string
  description: string
  path: string
  image: string
  imageAlt: string
  type: 'website' | 'article'
}

const home: PageMeta = {
  title: 'Chitikeshi Mahesh: AI/ML and software engineering portfolio',
  description:
    'Final-year CSE (AI & ML) student at SR University who builds software for campus problems, including SRU Buddy, the AI admissions assistant on the university’s website.',
  path: '/',
  image: 'og/home.png',
  imageAlt:
    'Chitikeshi Mahesh. I build software for problems I’ve seen up close. SRU Buddy, AI & ML Club, BNP Paribas Innoversité finalist.',
  type: 'website',
}

export function metaFor(path: string): PageMeta {
  const route = matchRoute(path)
  if (route.name === 'home') return home
  if (route.name === 'work') {
    const study = findWork(route.slug)
    if (study)
      return {
        title: `${study.name}: case study by Chitikeshi Mahesh`,
        description: study.description,
        path,
        image: `og/${study.slug}.png`,
        imageAlt: `${study.name}: ${study.oneLiner}`,
        type: 'article',
      }
  }
  return {
    ...home,
    title: 'Page not found | Chitikeshi Mahesh',
    description: 'This page does not exist. Explore Chitikeshi Mahesh’s work instead.',
    path,
  }
}

export const routes = ['/', ...work.map((w) => `/work/${w.slug}`)]

function escape(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/** Head tags for prerendering. `site` is the absolute origin + base, no trailing slash. */
export function headTags(path: string, site: string, notFound = false) {
  const meta = metaFor(path)
  const url = site + (meta.path === '/' ? '/' : meta.path + '/')
  const image = `${site}/${meta.image}`
  const person = {
    '@type': 'Person',
    name: profile.name,
    url: site + '/',
    email: 'mailto:' + profile.email,
    description: profile.title,
    affiliation: { '@type': 'CollegeOrUniversity', name: education.university },
    knowsAbout: ['Agentic AI', 'LangGraph', 'Retrieval-augmented generation', 'React', 'Node.js', 'PostgreSQL'],
    sameAs: [profile.github, profile.linkedin],
  }
  const route = matchRoute(path)
  const study = route.name === 'work' ? findWork(route.slug) : undefined
  const jsonLd = study
    ? {
        '@context': 'https://schema.org',
        '@type': 'CreativeWork',
        name: study.name,
        headline: `${study.name}: ${study.oneLiner}`,
        description: study.description,
        url,
        author: person,
        keywords: study.stack.join(', '),
      }
    : { '@context': 'https://schema.org', ...person }
  return [
    `<title>${escape(meta.title)}</title>`,
    `<meta name="description" content="${escape(meta.description)}" />`,
    notFound ? '<meta name="robots" content="noindex" />' : `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="${meta.type}" />`,
    `<meta property="og:site_name" content="Chitikeshi Mahesh" />`,
    `<meta property="og:title" content="${escape(meta.title)}" />`,
    `<meta property="og:description" content="${escape(meta.description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${image}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${escape(meta.imageAlt)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>`,
  ].join('\n    ')
}
