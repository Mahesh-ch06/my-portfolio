import { education, internship } from './profile'

// The About timeline, including competition results. Résumé facts only.

export interface Milestone {
  when: string
  title: string
  detail: string
  /** Competition result, shown as a tag. */
  result?: string
  now?: boolean
  link?: string
}

export const timeline: Milestone[] = [
  {
    when: '2023',
    title: 'Started at SR University',
    detail: 'B.Tech in Computer Science and Engineering, specialising in AI and ML.',
  },
  {
    when: '2024–25',
    title: 'Anveshan',
    result: 'Zonal runner-up',
    detail: 'Qualified for the international round.',
  },
  {
    when: '2025',
    title: 'AWS Generative AI Hackathon',
    result: 'Winner, SR University round',
    detail: 'Won the university’s internal round.',
  },
  {
    when: '2025–26',
    title: 'President, SR University AI & ML Club',
    detail:
      'Led the technical, design and outreach teams for a club of 1,500+ students and organised 6+ workshops, hackathons and guest talks. I also built the club’s website for registrations, announcements and activity tracking.',
    link: '/work/club-platform',
  },
  {
    when: '2026',
    title: 'BNP Paribas Innoversité',
    result: 'Finalist',
    detail: '24-hour hackathon in Bengaluru.',
  },
  {
    when: internship.period,
    title: 'Internship at Kakatiya Solutions',
    detail:
      'I build the retrieval and conversation workflows behind SRU Buddy on SR University’s website.',
    now: true,
    link: '/work/sru-buddy',
  },
  {
    when: education.graduation,
    title: 'Expected graduation',
    detail: `${education.degree}, CGPA ${education.cgpa}/10.`,
  },
]
