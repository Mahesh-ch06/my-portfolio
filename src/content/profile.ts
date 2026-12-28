// Single source of truth for identity and contact details.
// Keep the printable brief, timeline and public résumé in sync with this record.
const base = import.meta.env.BASE_URL

export const profile = {
  name: 'Chitikeshi Mahesh',
  familyName: 'Chitikeshi',
  firstName: 'Mahesh',
  /** How he introduces himself: the work, not the enrolment status. */
  headline: 'Software & AI Engineer',
  title: 'Software and AI engineer studying B.Tech CSE (AI & ML) at SR University',
  email: 'chitikeshimahesh6@gmail.com',
  phone: '+91 70132 95712',
  phoneHref: 'tel:+917013295712',
  location: 'Nizamabad, Telangana, India',
  github: 'https://github.com/Mahesh-ch06',
  githubHandle: 'Mahesh-ch06',
  linkedin: 'https://www.linkedin.com/in/mahesh-chitikeshi-b7a0982b9/',
  resume: base + 'Resume_Mahesh.pdf',
  resumeDownloadName: 'Chitikeshi-Mahesh-Resume.pdf',
  seeking: 'AI/ML and software engineering roles',
}

export const education = {
  degree: 'B.Tech in Computer Science and Engineering (AI & ML)',
  short: 'B.Tech CSE (AI & ML)',
  university: 'SR University',
  city: 'Warangal, Telangana',
  graduation: 'May 2027',
  cgpa: '8.90',
}

export const internship = {
  organization: 'Kakatiya Solutions',
  title: 'AI/ML Intern',
  city: 'Warangal',
  period: 'Jul 2026 – present',
}

export const club = {
  organization: 'SR University AI & ML Club',
  title: 'President',
  period: '2025–2026',
  students: '1,500+',
  events: '6+',
  teams: ['technical', 'design', 'outreach'],
}
