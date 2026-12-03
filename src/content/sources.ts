import { profile } from './profile'

// Evidence a visitor can open to verify a claim. Cited inline with <Cite id="…" />
// and listed under "Sources" at the end of each page.
export type SourceKind = 'Live product' | 'Demo' | 'Résumé' | 'Code' | 'Profile'

export interface Source {
  title: string
  detail: string
  href: string
  kind: SourceKind
}

export const sources = {
  sruOfficial: {
    title: 'SRU Buddy on SR University’s website',
    detail: 'The assistant as published on the university’s official site.',
    href: 'https://sru.edu.in/sru-buddy-widget/',
    kind: 'Live product',
  },
  sruDemo: {
    title: 'SRU Buddy public demo',
    detail: 'A hosted demo of the admissions assistant.',
    href: 'https://university-ai-companion.vercel.app',
    kind: 'Demo',
  },
  resumeInternship: {
    title: 'Résumé: AI/ML Intern, Kakatiya Solutions',
    detail:
      'SRU Buddy scope and evaluation: four rounds of 1,000 simulated students each.',
    href: profile.resume,
    kind: 'Résumé',
  },
  resumeClub: {
    title: 'Résumé: President, SR University AI & ML Club',
    detail: 'Teams led, students supported and events organised, 2025–2026.',
    href: profile.resume,
    kind: 'Résumé',
  },
  resumeAwards: {
    title: 'Résumé: achievements and certifications',
    detail: 'Hackathon results, Azure AI-900 and LeetCode practice.',
    href: profile.resume,
    kind: 'Résumé',
  },
  clubSite: {
    title: 'SR University AI & ML Club website',
    detail: 'The live club platform for event registration and announcements.',
    href: 'https://www.sruaiml.club/',
    kind: 'Live product',
  },
  clubNotes: {
    title: 'Club platform notes on GitHub',
    detail: 'Public project notes in Mahesh’s GitHub profile README.',
    href: 'https://github.com/Mahesh-ch06/Mahesh-ch06#sr-university-aiml-club-platform',
    kind: 'Code',
  },
  github: {
    title: 'GitHub: Mahesh-ch06',
    detail: 'Public repositories and project notes.',
    href: profile.github,
    kind: 'Code',
  },
  linkedin: {
    title: 'LinkedIn profile',
    detail: 'Professional profile and history.',
    href: profile.linkedin,
    kind: 'Profile',
  },
} satisfies Record<string, Source>

export type SourceId = keyof typeof sources
