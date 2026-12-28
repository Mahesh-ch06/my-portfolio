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
  title: `${profile.name} | ${profile.headline}`,
  description:
    `Software and AI engineer graduating from ${education.university} in ${education.graduation}. Explore SRU Buddy, CampusOS, UniSync and my AI & ML Club leadership.`,
  path: '/',
  image: 'og/home.png',
  imageAlt:
    'Chitikeshi Mahesh, Software & AI Engineer. An illustrated campus connects three projects and a leadership story.',
  type: 'website',
}

export function metaFor(path: string): PageMeta {
  const route = matchRoute(path)
  if (route.name === 'home') return home
  if (route.name === 'leadership') return {
    title: 'AI & ML Club leadership | Chitikeshi Mahesh',
    description: 'How I led the technical, design and outreach teams as president of the AI & ML Club at SR University.',
    path,
    image: 'og/leadership.png',
    imageAlt: 'Leadership at the SR University AI & ML Club',
    type: 'article',
  }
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

export const routes = ['/', ...work.map((w) => `/work/${w.slug}`), '/leadership']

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
  const jsonLd = schemaFor(path, url, site)
  return [
    `<title data-page>${escape(meta.title)}</title>`,
    `<meta data-page name="description" content="${escape(meta.description)}" />`,
    notFound ? '<meta data-page name="robots" content="noindex" />' : `<link data-page rel="canonical" href="${url}" />`,
    `<meta data-page property="og:type" content="${meta.type}" />`,
    `<meta data-page property="og:site_name" content="Chitikeshi Mahesh" />`,
    `<meta data-page property="og:title" content="${escape(meta.title)}" />`,
    `<meta data-page property="og:description" content="${escape(meta.description)}" />`,
    `<meta data-page property="og:url" content="${url}" />`,
    `<meta data-page property="og:image" content="${image}" />`,
    `<meta data-page property="og:image:width" content="1200" />`,
    `<meta data-page property="og:image:height" content="630" />`,
    `<meta data-page property="og:image:alt" content="${escape(meta.imageAlt)}" />`,
    `<meta data-page name="twitter:card" content="summary_large_image" />`,
    `<script data-page type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>`,
  ].join('\n    ')
}

function schemaFor(path: string, url: string, site: string) {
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
  if (route.name === 'leadership') return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: metaFor(path).title,
    description: metaFor(path).description,
    url,
    author: person,
  }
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
  return jsonLd
}

// The same metadata must follow navigation, Back and Forward as on a direct visit.
export function updateHead(path: string) {
  const site = (import.meta.env.VITE_PUBLIC_SITE_URL || 'https://www.mahesh06.in').replace(/\/+$/, '')
  const notFound = !routes.includes(path)
  const page = document.createElement('template')
  page.innerHTML = headTags(notFound ? '/404' : path, site, notFound)
  document.head.querySelectorAll('[data-page]').forEach((element) => element.remove())
  document.head.append(page.content)
  document.title = metaFor(path).title
}
