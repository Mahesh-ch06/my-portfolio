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
    when: 'Jul 2026',
    title: 'Internship at Kakatiya Solutions',
    detail:
      'As an AI/ML intern, building the retrieval and conversation workflows behind SRU Buddy, now on SR University’s website.',
    now: true,
    link: '/work/sru-buddy',
  },
  {
    when: 'May 2027',
    title: 'Graduating',
    detail: 'B.Tech in Computer Science and Engineering (AI & ML), CGPA 8.75.',
  },
]
