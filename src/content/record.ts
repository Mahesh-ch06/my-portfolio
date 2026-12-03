import type { SourceId } from './sources'

// Awards, credentials, timeline and skills. Résumé facts only.

export interface Recognition {
  year: string
  title: string
  result: string
  detail: string
  source: SourceId
}

export const recognition: Recognition[] = [
  {
    year: '2026',
    title: 'BNP Paribas Innoversité',
    result: 'Finalist',
    detail: '24-hour hackathon, Bengaluru.',
    source: 'resumeAwards',
  },
  {
    year: '2025',
    title: 'AWS Generative AI Hackathon',
    result: 'Winner, SR University round',
    detail: 'Won the university’s internal round.',
    source: 'resumeAwards',
  },
  {
    year: '2024–25',
    title: 'Anveshan',
    result: 'Zonal runner-up',
    detail: 'Qualified for the international round.',
    source: 'resumeAwards',
  },
]

export const credentials: Recognition[] = [
  {
    year: 'Certified',
    title: 'Microsoft Certified: Azure AI Fundamentals',
    result: 'AI-900',
    detail: 'Core machine learning and Azure AI services.',
    source: 'resumeAwards',
  },
  {
    year: 'Practice',
    title: 'LeetCode',
    result: '100+ problems',
    detail: 'Data structures and algorithms practice.',
    source: 'resumeAwards',
  },
]

export interface Milestone {
  when: string
  title: string
  detail: string
  now?: boolean
  link?: string
}

export const timeline: Milestone[] = [
  {
    when: '2023',
    title: 'Started B.Tech CSE (AI & ML) at SR University',
    detail: 'Computer science with a specialisation in artificial intelligence and machine learning.',
  },
  {
    when: '2024–25',
    title: 'Anveshan zonal runner-up',
    detail: 'Qualified for the international round.',
  },
  {
    when: '2025',
    title: 'Won the AWS Generative AI Hackathon at SR University',
    detail: 'First place in the university’s internal round.',
  },
  {
    when: '2025–26',
    title: 'President, SR University AI & ML Club',
    detail:
      'Led technical, design and outreach teams for 1,500+ students and built the club’s platform.',
    link: '/work/club-platform',
  },
  {
    when: '2026',
    title: 'Finalist, BNP Paribas Innoversité',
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

export interface SkillArea {
  area: string
  items: string[]
  provenIn: { label: string; slug: string }[]
}

export const skills: SkillArea[] = [
  {
    area: 'Applied AI',
    items: [
      'Agentic AI',
      'LangGraph',
      'LangChain',
      'Retrieval-augmented generation',
      'Vector databases',
      'LLM APIs',
      'scikit-learn',
      'Pandas',
      'NumPy',
    ],
    provenIn: [{ label: 'SRU Buddy', slug: 'sru-buddy' }],
  },
  {
    area: 'Languages',
    items: ['Python', 'Java', 'JavaScript', 'SQL', 'HTML', 'CSS'],
    provenIn: [{ label: 'SRU Buddy', slug: 'sru-buddy' }],
  },
  {
    area: 'Web & mobile',
    items: ['React', 'Next.js', 'React Native', 'Tailwind CSS', 'TanStack Query'],
    provenIn: [
      { label: 'CampusOS', slug: 'campusos' },
      { label: 'Club Platform', slug: 'club-platform' },
      { label: 'UniSyntx', slug: 'unisyntx' },
    ],
  },
  {
    area: 'Back end & data',
    items: [
      'Node.js',
      'Express',
      'REST APIs',
      'PostgreSQL',
      'Supabase',
      'MongoDB',
      'Firebase',
      'MySQL',
    ],
    provenIn: [
      { label: 'Club Platform', slug: 'club-platform' },
      { label: 'UniSyntx', slug: 'unisyntx' },
      { label: 'CampusOS', slug: 'campusos' },
    ],
  },
  {
    area: 'Tools & cloud',
    items: ['Git', 'GitHub', 'Postman', 'Azure'],
    provenIn: [],
  },
  {
    area: 'Foundations',
    items: [
      'Data structures & algorithms',
      'Object-oriented programming',
      'Database management systems',
      'Operating systems',
      'Computer networks',
    ],
    provenIn: [],
  },
]
