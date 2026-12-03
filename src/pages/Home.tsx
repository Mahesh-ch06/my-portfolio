import type { ReactNode } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  Download,
  Github,
  Linkedin,
  Mail,
  Phone,
  Printer,
} from 'lucide-react'
import Trace from '../components/figures/Trace'
import CampusGrid from '../components/figures/CampusGrid'
import { ClubFlow, MatchFlow } from '../components/figures/Flows'
import { Screenshot } from '../components/ProjectFigure'
import { Cite, SourceList, SourcesScope } from '../components/Cite'
import CopyEmail from '../components/CopyEmail'
import ContactForm from '../components/ContactForm'
import { club, education, internship, profile } from '../content/profile'
import { credentials, recognition, skills, timeline } from '../content/record'
import { alsoBuilt, work, type CaseStudy } from '../content/work'
import type { SourceId } from '../content/sources'
import { href } from '../lib/router'

// Printed on the one-page brief so a paper copy leads back to the site.
const siteHost = (import.meta.env.VITE_PUBLIC_SITE_URL || 'https://www.mahesh06.in')
  .replace(/^https?:\/\//, '')
  .replace(/\/+$/, '')

const homeSources: SourceId[] = [
  'sruOfficial',
  'resumeInternship',
  'resumeClub',
  'clubSite',
  'resumeAwards',
  'sruDemo',
  'clubNotes',
  'github',
  'linkedin',
]

function SectionHead({ n, id, title, lede }: { n: string; id: string; title: string; lede?: ReactNode }) {
  return (
    <header className="sec-head">
      <p className="sec-num" aria-hidden="true">
        § {n}
      </p>
      <div>
        <h2 id={id + '-title'}>{title}</h2>
        {lede && <p className="sec-lede">{lede}</p>}
      </div>
    </header>
  )
}

function printBrief() {
  const root = document.documentElement
  root.classList.add('print-brief')
  const done = () => {
    root.classList.remove('print-brief')
    window.removeEventListener('afterprint', done)
  }
  window.addEventListener('afterprint', done)
  window.print()
}

function Hero() {
  return (
    <section className="hero wrap" aria-labelledby="hero-title">
      <div className="hero-copy">
        <p className="hero-kicker">
          <span className="live-dot" aria-hidden="true" />
          {profile.name}
          <span className="sep" aria-hidden="true">
            ·
          </span>
          <span className="hero-kicker-role">
            Final-year {education.short}, {education.university}
          </span>
        </p>
        <h1 id="hero-title" className="hero-title">
          I build software for problems I’ve seen{' '}
          <span className="pen-mark">
            up close.
            <svg viewBox="0 0 200 14" preserveAspectRatio="none" aria-hidden="true" focusable="false">
              <path d="M3 9.5C38 4.2 84 2.6 126 4.4c25 1 47 3.1 71 6.2" />
            </svg>
          </span>
        </h1>
        <p className="hero-lede">
          At SR University, applicants kept asking the same questions: am I eligible, and what will
          it cost? During my internship at {internship.organization}, I built the workflows behind{' '}
          <a href={href('/work/sru-buddy')}>SRU Buddy</a>, the assistant that now answers them on the
          university’s{' '}
          <span className="nowrap">
            website.
            <Cite id="sruOfficial" />
          </span>{' '}
          I tested it on four rounds of 1,000 simulated{' '}
          <span className="nowrap">
            students.
            <Cite id="resumeInternship" />
          </span>
        </p>
        <p className="hero-sub">
          My other projects began the same way: a timetable that lists every section when you only
          need yours, a club run on spreadsheets, lost-and-found reports that never get matched.
        </p>
        <div className="hero-actions">
          <a className="btn btn-ink btn-large" href={href('/work/sru-buddy')}>
            Read the SRU Buddy case study <ArrowRight size={17} aria-hidden="true" />
          </a>
          <a className="btn btn-line btn-large" href={profile.resume} download={profile.resumeDownloadName}>
            <Download size={17} aria-hidden="true" /> Download résumé
          </a>
          <CopyEmail className="btn btn-quiet btn-large" />
        </div>
      </div>
      <div className="hero-figure">
        <Trace compact />
      </div>
      <dl className="hero-facts">
        <div>
          <dt>Built</dt>
          <dd>
            <a href="https://sru.edu.in/sru-buddy-widget/" target="_blank" rel="noopener">
              SRU Buddy, live on sru.edu.in <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          </dd>
        </div>
        <div>
          <dt>Led</dt>
          <dd>AI &amp; ML Club, {club.students} students</dd>
        </div>
        <div>
          <dt>Competed</dt>
          <dd>BNP Paribas Innoversité ’26 finalist</dd>
        </div>
        <div>
          <dt>Studying</dt>
          <dd>
            {education.short}, CGPA {education.cgpa}
          </dd>
        </div>
        <div>
          <dt>Graduating</dt>
          <dd>{education.graduation}</dd>
        </div>
      </dl>
    </section>
  )
}

function Brief() {
  return (
    <section id="brief" className="sec wrap brief" aria-labelledby="brief-title">
      <SectionHead
        n="01"
        id="brief"
        title="The 60-second brief"
        lede="The whole profile on one screen. Print it, or keep scrolling for the evidence."
      />
      <div className="sec-body">
        <div className="brief-sheet">
          <div className="brief-sheet-head">
            <div>
              <p className="brief-name">{profile.name}</p>
              <p className="brief-role">
                {education.short} · {education.university}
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
                Warangal. CGPA {education.cgpa}, graduating {education.graduation}.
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
                SRU Buddy, live on SR University’s official website. The AI &amp; ML Club platform for about
                1,500 students.
              </dd>
            </div>
            <div>
              <dt>Led</dt>
              <dd>
                President, SR University AI &amp; ML Club ({club.period}): technical, design and
                outreach teams; {club.events} workshops, hackathons and guest talks.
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
                Python, Java · LangGraph, LangChain, RAG · React, Next.js, React Native · Node.js,
                Express · PostgreSQL, Supabase, MongoDB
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
          <div className="brief-actions">
            <a className="btn btn-ink" href={profile.resume} download={profile.resumeDownloadName}>
              <Download size={16} aria-hidden="true" /> Résumé (PDF)
            </a>
            <CopyEmail className="btn btn-line" />
            <a className="btn btn-quiet" href={profile.linkedin} target="_blank" rel="noopener">
              <Linkedin size={16} aria-hidden="true" /> LinkedIn
            </a>
            <button type="button" className="btn btn-quiet print-button" onClick={printBrief}>
              <Printer size={16} aria-hidden="true" /> Print brief
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}

function StudyMeta({ study }: { study: CaseStudy }) {
  return (
    <dl className="meta-list">
      <div>
        <dt>Role</dt>
        <dd>{study.role}</dd>
      </div>
      {study.period && (
        <div>
          <dt>When</dt>
          <dd>{study.period}</dd>
        </div>
      )}
      {study.status && (
        <div>
          <dt>Status</dt>
          <dd>
            <span className="status-live">
              <span className="live-dot" aria-hidden="true" />
              {study.status}
            </span>
          </dd>
        </div>
      )}
      <div className="meta-stack">
        <dt>Stack</dt>
        <dd>{study.stack.join(' · ')}</dd>
      </div>
    </dl>
  )
}

function Spread({ study, visual }: { study: CaseStudy; visual: ReactNode }) {
  const caseHref = href('/work/' + study.slug)
  return (
    <article className="spread" aria-labelledby={'spread-' + study.slug}>
      <div className="spread-text">
        <p className="spread-index">
          <span className="spread-n">{study.index}</span> {study.kicker}
        </p>
        <h3 id={'spread-' + study.slug} className="spread-title">
          <a href={caseHref}>{study.name}</a>
        </h3>
        <p className="spread-one">{study.oneLiner}</p>
        <StudyMeta study={study} />
        <dl className="tldr">
          {study.tldr.map((item) => (
            <div key={item.label}>
              <dt>{item.label}</dt>
              <dd>{item.text}</dd>
            </div>
          ))}
        </dl>
        <div className="eng-only arch">
          <p className="arch-label">Architecture</p>
          <ol className="arch-chain">
            {study.architecture.map((stage) => (
              <li key={stage}>{stage}</li>
            ))}
          </ol>
        </div>
        <div className="spread-actions">
          <a className="btn btn-ink" href={caseHref}>
            Read the case study <ArrowRight size={16} aria-hidden="true" />
          </a>
          {study.links.map((link) => (
            <a key={link.href} className="text-link" href={link.href} target="_blank" rel="noopener">
              {link.label} <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          ))}
        </div>
      </div>
      <div className="spread-visual">{visual}</div>
    </article>
  )
}

function Work() {
  const [buddy, campus, clubStudy, unisyntx] = work
  return (
    <section id="work" className="sec wrap work" aria-labelledby="work-title">
      <SectionHead
        n="02"
        id="work"
        title="Selected work"
        lede="Four products, from an AI assistant on a university website to a lost-and-found app. Each has a full case study."
      />
      <div className="sec-body">
        <Spread study={buddy} visual={<Screenshot study={buddy} number={2} />} />
        <Spread study={campus} visual={<CampusGrid number={3} />} />
        <div className="work-pair">
          <Spread study={clubStudy} visual={<ClubFlow number={4} />} />
          <Spread study={unisyntx} visual={<MatchFlow number={5} />} />
        </div>
        <div className="also">
          <h3 className="also-title">Also built</h3>
          <ul className="also-list">
            {alsoBuilt.map((item) => (
              <li key={item.name}>
                <p className="also-name">
                  {item.href ? (
                    <a href={item.href} target="_blank" rel="noopener">
                      {item.name} <ArrowUpRight size={14} aria-hidden="true" />
                    </a>
                  ) : (
                    item.name
                  )}
                </p>
                <p className="also-detail">{item.detail}</p>
                <p className="also-tags">{item.tags.join(' · ')}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

function Journey() {
  return (
    <section id="journey" className="sec wrap journey" aria-labelledby="journey-title">
      <SectionHead
        n="03"
        id="journey"
        title="Journey"
        lede="I joined SR University in 2023 to study AI and ML. Hackathons came next, then running the AI & ML Club, then an internship where my work went onto the university’s own website."
      />
      <div className="sec-body">
        <ol className="timeline">
          {timeline.map((m) => (
            <li key={m.when + m.title} className={m.now ? 'is-now' : undefined}>
              <p className="timeline-when">{m.when}</p>
              <div className="timeline-body">
                <h3>
                  {m.link ? <a href={href(m.link)}>{m.title}</a> : m.title}
                  {m.now && <span className="now-tag">Now</span>}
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

function Leadership() {
  return (
    <section id="leadership" className="sec wrap leadership" aria-labelledby="leadership-title">
      <SectionHead n="04" id="leadership" title="Leadership" lede={`${club.title}, ${club.organization} · ${club.period}`} />
      <div className="sec-body">
        <p className="statement">
          I led the club’s technical, design and outreach teams, supporting more than 1,500 students
          through six or more workshops, hackathons and guest talks. I also built the club’s website
          for registrations, announcements and activity tracking.
          <Cite id="resumeClub" />
        </p>
        <dl className="figures">
          <div>
            <dt>Students supported</dt>
            <dd>{club.students}</dd>
          </div>
          <div>
            <dt>Teams led</dt>
            <dd>3</dd>
          </div>
          <div>
            <dt>Workshops, hackathons &amp; talks</dt>
            <dd>{club.events}</dd>
          </div>
          <div>
            <dt>Platform built</dt>
            <dd>
              <a href={href('/work/club-platform')}>
                Club site <ArrowRight size={18} aria-hidden="true" />
              </a>
            </dd>
          </div>
        </dl>
      </div>
    </section>
  )
}

function Evidence() {
  return (
    <section id="evidence" className="sec wrap evidence" aria-labelledby="evidence-title">
      <SectionHead
        n="05"
        id="evidence"
        title="Evidence"
        lede={
          <>
            Competitions and credentials, all listed on my résumé.
            <Cite id="resumeAwards" />
          </>
        }
      />
      <div className="sec-body">
        <table className="ledger">
          <caption className="visually-hidden">Competition results and credentials</caption>
          <thead>
            <tr>
              <th scope="col">Year</th>
              <th scope="col">Recognition</th>
              <th scope="col">Result</th>
              <th scope="col">Detail</th>
            </tr>
          </thead>
          <tbody>
            {[...recognition, ...credentials].map((row) => (
              <tr key={row.title}>
                <td className="ledger-year">{row.year}</td>
                <th scope="row">{row.title}</th>
                <td className="ledger-result">{row.result}</td>
                <td className="ledger-detail">{row.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function Toolkit() {
  return (
    <section id="toolkit" className="sec wrap toolkit" aria-labelledby="toolkit-title">
      <SectionHead
        n="06"
        id="toolkit"
        title="Toolkit"
        lede="Each area links to the projects where I used it."
      />
      <div className="sec-body">
        <dl className="toolkit-list">
          {skills.map((group) => (
            <div key={group.area}>
              <dt>{group.area}</dt>
              <dd>
                <p className="toolkit-items">{group.items.join(', ')}</p>
                {group.provenIn.length > 0 && (
                  <p className="toolkit-proof">
                    <span>Used in</span>
                    {group.provenIn.map((p) => (
                      <a key={p.slug} href={href('/work/' + p.slug)}>
                        {p.label}
                      </a>
                    ))}
                  </p>
                )}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}

function Contact() {
  return (
    <section id="contact" className="sec wrap contact" aria-labelledby="contact-title">
      <SectionHead n="07" id="contact" title="Contact" />
      <div className="sec-body contact-grid">
        <div className="contact-direct">
          <p className="contact-big">Hiring for an AI/ML or software engineering role? Let’s talk.</p>
          <a className="contact-email" href={'mailto:' + profile.email}>
            {profile.email}
          </a>
          <div className="contact-actions">
            <CopyEmail className="btn btn-line" />
            <a className="btn btn-quiet" href={profile.resume} download={profile.resumeDownloadName}>
              <Download size={16} aria-hidden="true" /> Résumé
            </a>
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
        <div className="contact-form-wrap">
          <h3 className="form-title">Or send a message</h3>
          <ContactForm />
        </div>
      </div>
    </section>
  )
}

export default function Home() {
  return (
    <SourcesScope ids={homeSources}>
      <Hero />
      <Brief />
      <Work />
      <Journey />
      <Leadership />
      <Evidence />
      <Toolkit />
      <Contact />
      <div className="wrap sources-wrap">
        <SourceList ids={homeSources} />
      </div>
    </SourcesScope>
  )
}
