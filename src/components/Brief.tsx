import { club, education, internship, profile } from '../content/profile'
import { work } from '../content/work'
import { credential } from '../content/record'

const siteHost = (import.meta.env.VITE_PUBLIC_SITE_URL || 'https://www.mahesh06.in')
  .replace(/^https?:\/\//, '')
  .replace(/\/+$/, '')

export default function Brief() {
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
                Buddy. Tested follow-ups in four rounds of 1,000 simulated applicants each.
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
                Python, Java · LangGraph, LangChain, RAG · React, React Native · Node.js, Express · Clerk, Supabase, PostgreSQL
              </dd>
            </div>
            <div>
              <dt>Credential</dt>
              <dd>{credential}</dd>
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
