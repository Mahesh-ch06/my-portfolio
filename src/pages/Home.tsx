import {
  ArrowDown, ArrowRight, ArrowUpRight, Briefcase, Github,
  GraduationCap, Linkedin, Mail, Trophy, Users,
} from 'lucide-react'
import ProjectMap, { ProjectIcon } from '../components/ProjectMap'
import ProjectDemo from '../components/ProjectDemo'
import CopyEmail from '../components/CopyEmail'
import Contact from '../components/ContactForm'
import ViewSwitch from '../components/ViewSwitch'
import Experience from '../components/Experience'
import { club, education, internship, profile } from '../content/profile'
import { alsoBuilt, work, type CaseStudy } from '../content/work'
import { href } from '../lib/router'

function Hero() {
  return (
    <section className="hero wrap" aria-labelledby="hero-title">
      <div className="hero-copy">
        <p className="availability">
          <span className="live-dot" aria-hidden="true" /> Open to work
          <span className="divider" aria-hidden="true" />
          <span>Graduating {education.graduation}</span>
        </p>
        <h1 id="hero-title">
          {profile.familyName}{' '}
          <span>{profile.firstName}.
            <svg viewBox="0 0 52 49" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round">
              <path d="M6 23L9 5M20 27L36 9M28 40L48 37" />
            </svg>
          </span>
        </h1>
        <p className="hero-role">{profile.headline}</p>
        <p className="hero-lede">
          At Kakatiya Solutions, I build the AI workflows behind{' '}
          <a id="intro-buddy" href={href('/work/sru-buddy')}>SRU Buddy</a>. SR University applicants enter their marks once to check eligibility, fees and scholarships.
        </p>
        <div className="hero-actions">
          <a className="btn btn-blue btn-large" href="#work">View projects <ArrowDown size={18} aria-hidden="true" /></a>
          <a className="btn btn-line btn-large" href="#contact"><Mail size={18} aria-hidden="true" /> Get in touch</a>
        </div>
        <div className="hero-links">
          <a href={profile.github} target="_blank" rel="noopener"><Github size={18} aria-hidden="true" /> GitHub</a>
          <a href={profile.linkedin} target="_blank" rel="noopener"><Linkedin size={18} aria-hidden="true" /> LinkedIn</a>
          <CopyEmail className="inline-copy" />
        </div>
      </div>
      <ProjectMap />
      <ul className="facts" aria-label="Highlights">
        {[
          { Icon: Briefcase, title: internship.title, text: internship.organization, link: href('/work/sru-buddy') + '#evidence' },
          { Icon: GraduationCap, title: education.short, text: `${education.university} · ${education.cgpa} CGPA`, link: '#education' },
          { Icon: Users, title: 'AI & ML Club President', text: `${club.students} students · ${club.period}`, link: href('/leadership') },
          { Icon: Trophy, title: 'BNP Paribas finalist', text: 'Innoversité 2026 · Bengaluru', link: '#bnp' },
        ].map(({Icon, title, text, link}, index) => (
          <li key={title}>
            <a href={link} id={'highlight-' + index}>
              <Icon aria-hidden="true" />
              <div><strong>{title}</strong><span>{text}</span></div>
              <ArrowUpRight aria-hidden="true" className="fact-arrow" />
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}

const introductions = {
  trace: {
    label: 'Featured · Applied AI',
    summary: 'I built the admissions workflows at SR University. Students can ask about scholarships without entering their marks a second time.',
    focus: 'Try a follow-up',
  },
  campus: {
    label: 'Student timetable',
    summary: 'I built a personal timetable from a university-wide schedule. A student’s section and electives decide which class and room appear next.',
    focus: 'Change the elective',
  },
  match: {
    label: 'Mobile · Lost & found',
    summary: 'I built a lost-and-found app that compares photos, descriptions and locations. The finder checks a private detail before approving a claim.',
    focus: 'Pick a bag',
  },
}

function Project({ study }: { study: CaseStudy }) {
  const url = href('/work/' + study.slug)
  const { label, summary, focus } = introductions[study.figure]
  const official = study.flagship && study.links[0]
  return (
    <article className={study.flagship ? 'project featured' : 'project'} data-kind={study.figure} aria-labelledby={'project-' + study.slug}>
      <div className="project-copy">
        <p className="project-label"><ProjectIcon kind={study.figure} />{label}</p>
        <h3 id={'project-' + study.slug}><a id={study.slug + '-title'} href={url}>{study.name}</a></h3>
        <p className="project-summary">{summary}</p>
      </div>
      <div className="project-preview">
        <ProjectDemo kind={study.figure} />
        <p className="hand-note" aria-hidden="true">
          {focus}
          <svg viewBox="0 0 54 26" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 9Q24 26 50 3M40 4L51 2L50 13" />
          </svg>
        </p>
      </div>
      <div className="project-detail">
        {study.flagship && <p className="project-proof">Tested in four rounds with 1,000 simulated students per round.</p>}
        <p className="tools"><span className="visually-hidden">Built with </span>{study.stack.join(' · ')}</p>
        <div className="eng-only arch">
          <p className="arch-label">Architecture</p>
          <ol className="arch-chain">
            {study.architecture.map((stage) => <li key={stage}>{stage}</li>)}
          </ol>
          <a id={study.slug + '-decisions'} className="reading-link" href={url + '#decisions'}>Engineering decisions <ArrowRight size={16} aria-hidden="true" /></a>
        </div>
        <div className="project-actions">
          <a id={study.slug + '-story'} className="case-link" href={url}>Read case study<span className="visually-hidden"> for {study.name}</span><ArrowRight size={17} aria-hidden="true" /></a>
          {official && (
            <a className="external" href={official.href} target="_blank" rel="noopener">
              {official.label} <ArrowUpRight size={15} aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </article>
  )
}

function Work() {
  return (
    <section id="work" className="wrap work" aria-labelledby="work-title">
      <header className="work-top">
        <h2 id="work-title">Selected projects<span>.</span></h2>
        <ViewSwitch id="work-view" />
      </header>
      <div className="projects">
        {work.map((study) => <Project key={study.slug} study={study} />)}
      </div>
      <details id="archive" className="also">
        <summary>More work &amp; source code <span>({alsoBuilt.length})</span></summary>
        <ul className="also-list">
          {alsoBuilt.map((item) => (
            <li key={item.name}>
              <p className="also-name">
                {item.href ? (
                  <a href={item.href} target="_blank" rel="noopener">
                    {item.name} <span className="source-type">{item.linkType}</span> <ArrowUpRight size={14} aria-hidden="true" />
                  </a>
                ) : item.name}
              </p>
              <p className="also-detail">{item.detail}</p>
              <p className="also-tags">{item.tags.join(' · ')}</p>
            </li>
          ))}
        </ul>
      </details>
    </section>
  )
}

export default function Home() {
  return (
    <>
      <Hero />
      <Work />
      <Experience />
      <Contact />
    </>
  )
}
