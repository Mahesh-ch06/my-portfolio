import {
  ArrowDown, ArrowRight, ArrowUpRight, Briefcase, FileText, Github,
  GraduationCap, Linkedin, Mail, Phone, Printer, Trophy, Users,
} from 'lucide-react'
import ProjectMap, { ProjectIcon } from '../components/ProjectMap'
import ProjectDemo from '../components/ProjectDemo'
import CopyEmail from '../components/CopyEmail'
import ContactForm from '../components/ContactForm'
import ViewSwitch from '../components/ViewSwitch'
import { ResumeLink } from '../components/ResumeViewer'
import { club, education, internship, profile } from '../content/profile'
import { timeline } from '../content/record'
import { alsoBuilt, work, type CaseStudy } from '../content/work'
import { href } from '../lib/router'
import { printBrief } from '../lib/print'

const siteHost = (import.meta.env.VITE_PUBLIC_SITE_URL || 'https://www.mahesh06.in')
  .replace(/^https?:\/\//, '')
  .replace(/\/+$/, '')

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
          I build tools for students at SR University. I wrote the AI workflows behind{' '}
          <a href={href('/work/sru-buddy')}>SRU Buddy</a>, which helps applicants check eligibility and estimate fees.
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
        <li>
          <Briefcase aria-hidden="true" />
          <div><strong>{internship.title}</strong><span>{internship.organization}</span></div>
        </li>
        <li>
          <GraduationCap aria-hidden="true" />
          <div><strong>{education.short}</strong><span>{education.university} · {education.cgpa} CGPA</span></div>
        </li>
        <li>
          <Users aria-hidden="true" />
          <div><strong><a href={href('/leadership')}>AI &amp; ML Club President</a></strong><span>{club.students} students · {club.period}</span></div>
        </li>
        <li>
          <Trophy aria-hidden="true" />
          <div><strong>BNP Paribas finalist</strong><span>Innoversité 2026 · Bengaluru</span></div>
        </li>
      </ul>
    </section>
  )
}

function Brief() {
  return (
    // A one-page candidate sheet that exists only on paper ("Print one-page brief").
    // On screen the same facts are in the hero, About and the résumé.
    <section id="brief" className="sec wrap brief" aria-label="One-page brief">
      <div className="sec-body">
        <div className="brief-sheet">
          <div className="brief-sheet-head">
            <div>
              <p className="brief-name">{profile.name}</p>
              <p className="brief-role">
                {profile.headline} · {education.short}, {education.university}
              </p>
            </div>
            <p className="brief-contact">
              <a href={'mailto:' + profile.email}>{profile.email}</a>
              <a href={profile.phoneHref}>{profile.phone}</a>
              <span>{profile.location}</span>
            </p>
          </div>
          <dl className="brief-grid">
            <div>
              <dt>Who</dt>
              <dd>
                Final-year B.Tech in Computer Science and Engineering (AI &amp; ML) at SR University,
                Warangal. CGPA {education.cgpa}/10, graduating {education.graduation}.
              </dd>
            </div>
            <div>
              <dt>Internship</dt>
              <dd>
                {internship.title} at {internship.organization} ({internship.period}), working on SRU
                Buddy.
              </dd>
            </div>
            <div>
              <dt>Built</dt>
              <dd>
                SRU Buddy for admissions, CampusOS for personal timetables and UniSync for lost items.
              </dd>
            </div>
            <div>
              <dt>Led</dt>
              <dd>
                As AI &amp; ML Club President ({club.period}), I led three teams and organised {club.events} events for a community of {club.students} students.
              </dd>
            </div>
            <div>
              <dt>Competed</dt>
              <dd>
                BNP Paribas Innoversité 2026 finalist. AWS Generative AI Hackathon, SR University round
                winner. Anveshan 2024–25 zonal runner-up.
              </dd>
            </div>
            <div>
              <dt>Core stack</dt>
              <dd>
                Python, Java · LangGraph, LangChain, RAG · React, React Native · Node.js, Express · PostgreSQL, Supabase
              </dd>
            </div>
            <div>
              <dt>Credential</dt>
              <dd>Microsoft Certified: Azure AI Fundamentals (AI-900)</dd>
            </div>
            <div>
              <dt>Open to</dt>
              <dd>{profile.seeking}</dd>
            </div>
          </dl>
          <div className="brief-print-foot print-only">
            <p>
              <strong>Case studies:</strong> {work.map((w) => w.name).join(' · ')}. Full write-ups
              at {siteHost}.
            </p>
            <p>
              GitHub: {profile.github.replace('https://', '')} · LinkedIn:{' '}
              {profile.linkedin.replace('https://www.', '').replace(/\/$/, '')}
            </p>
          </div>
        </div>
      </div>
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
        <h3 id={'project-' + study.slug}><a href={url}>{study.name}</a></h3>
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
        </div>
        <div className="project-actions">
          <a className="case-link" href={url}>Read case study<span className="visually-hidden"> for {study.name}</span><ArrowRight size={17} aria-hidden="true" /></a>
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
      <details className="also">
        <summary>More projects <span>({alsoBuilt.length})</span></summary>
        <ul className="also-list">
          {alsoBuilt.map((item) => (
            <li key={item.name}>
              <p className="also-name">
                {item.href ? (
                  <a href={item.href} target="_blank" rel="noopener">
                    {item.name} <ArrowUpRight size={14} aria-hidden="true" />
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

function About() {
  return (
    <section id="about" className="sec wrap journey" aria-labelledby="about-title">
      {/* Older links pointed at /#journey. */}
      <span id="journey" aria-hidden="true" />
      <header className="sec-head">
        <h2 id="about-title">About me<span>.</span></h2>
        <p className="sec-lede">I study computer science at SR University in Warangal. As AI &amp; ML Club president, I led the technical, design and outreach teams.</p>
        <p className="sec-lede">At Kakatiya Solutions, I work on the AI that helps applicants navigate admissions.</p>
        <ResumeLink className="btn btn-line"><FileText size={17} aria-hidden="true" /> View résumé</ResumeLink>
      </header>
      <div className="sec-body">
        <ol className="timeline">
          {timeline.map((m) => (
            <li key={m.when + m.title} className={m.now ? 'is-now' : undefined}>
              <p className="timeline-when">{m.when}</p>
              <div className="timeline-body">
                <h3>
                  {m.link ? <a href={href(m.link)}>{m.title}</a> : m.title}
                  {m.result && (
                    <span className="result-tag">
                      <span className="visually-hidden">, </span>
                      {m.result}
                    </span>
                  )}
                  {m.now && (
                    <span className="now-tag">
                      <span className="visually-hidden">, </span>Now
                    </span>
                  )}
                </h3>
                <p>{m.detail}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

function Contact() {
  return (
    <section id="contact" className="wrap contact" aria-labelledby="contact-title">
      <div className="contact-grid">
        <div className="contact-direct">
          <h2 id="contact-title">Get in touch<span>.</span></h2>
          <p className="sec-lede">I’m open to {profile.seeking}. The best way to reach me is by email.</p>
          <a className="contact-email" href={'mailto:' + profile.email}>
            {profile.email}
          </a>
          <div className="contact-actions">
            <CopyEmail className="btn btn-line" />
            <ResumeLink className="btn btn-quiet">
              <FileText size={16} aria-hidden="true" /> View résumé
            </ResumeLink>
            <button type="button" className="btn btn-quiet print-button js-only" onClick={printBrief}>
              <Printer size={16} aria-hidden="true" /> Print one-page brief
            </button>
          </div>
          <ul className="contact-links">
            <li>
              <a href={'mailto:' + profile.email}>
                <Mail size={16} aria-hidden="true" /> Email
              </a>
            </li>
            <li>
              <a href={profile.phoneHref}>
                <Phone size={16} aria-hidden="true" /> {profile.phone}
              </a>
            </li>
            <li>
              <a href={profile.linkedin} target="_blank" rel="noopener">
                <Linkedin size={16} aria-hidden="true" /> LinkedIn
              </a>
            </li>
            <li>
              <a href={profile.github} target="_blank" rel="noopener">
                <Github size={16} aria-hidden="true" /> GitHub
              </a>
            </li>
          </ul>
        </div>
        <div className="contact-form-wrap js-only">
          <h3 className="form-title">Or send a message</h3>
          <ContactForm />
        </div>
      </div>
    </section>
  )
}

export default function Home() {
  return (
    <>
      <Hero />
      <Work />
      <About />
      <Contact />
      <Brief />
    </>
  )
}
