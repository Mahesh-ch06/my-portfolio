import { ArrowLeft, ArrowRight, ArrowUpRight, Code2, FileText } from 'lucide-react'
import Walkthrough from '../components/Walkthrough'
import ViewSwitch from '../components/ViewSwitch'
import { ProjectIcon } from '../components/ProjectMap'
import ProjectFigure, { Screenshot } from '../components/ProjectFigure'
import ProjectDemo from '../components/ProjectDemo'
import { ResumeLink } from '../components/ResumeViewer'
import { profile } from '../content/profile'
import { work, workflowTests, type CaseStudy } from '../content/work'
import { useContact } from '../contexts/Contact'
import { href, useRouter } from '../lib/router'
import { useView } from '../lib/view'

export default function CaseStudyPage({ study }: { study: CaseStudy }) {
  const { setView } = useView()
  const { show } = useContact()
  const { origin } = useRouter()
  const fromMap = origin?.startsWith('pin-')
  const fromProject = origin?.startsWith(study.slug + '-')
  const fromAbout = origin === 'experience-buddy' || origin?.startsWith('skill-')
  const returnLabel = fromAbout ? 'Back to About' : fromMap ? 'Back to campus' : fromProject ? 'Back to ' + study.name : 'All projects'
  const canReturn = fromMap || fromProject || fromAbout
  const back = canReturn ? href('/#' + origin) : href('/#work')
  const position = work.findIndex((w) => w.slug === study.slug)
  const next = work[(position + 1) % work.length]
  const hasEngineerNotes = study.sections.some((s) => s.engineer)

  return (
    <article className="case" aria-labelledby="case-title">
        <div className="case-bar wrap">
          <a className="back-link" href={back} data-return={canReturn || undefined}>
            <ArrowLeft size={15} aria-hidden="true" /> {returnLabel}
          </a>
          <ViewSwitch id="case-view" />
        </div>
        <header className="case-hero wrap story-hero" data-kind={study.figure}>
          <div className="case-hero-main">
            <div className="case-heading">
              <p className="case-kicker">
                <ProjectIcon kind={study.figure} />
                {study.kicker}
              </p>
              <h1 id="case-title" className="case-title">
                {study.name}
              </h1>
              <p className="case-one">{study.oneLiner}</p>
              {study.flagship && <div id="evidence" className="evidence">
                <p id="role"><strong>{study.role}</strong></p>
                <p>I built the workflow that carries an applicant’s marks from an eligibility check into a scholarship question.</p>
                <a className="btn btn-ink" href={study.links[0].href} target="_blank" rel="noopener">
                  Try it at SR University <ArrowUpRight size={16} aria-hidden="true" />
                </a>
                <details id="validation" className="proof-details">
                  <summary>How I tested it</summary>
                  <p>In this example, 670 out of 1,000 becomes 67%. The test checks that the scholarship step uses the saved 67% without asking for marks again. The score alone doesn’t determine an award.</p>
                  <p>I ran four rounds with 1,000 simulated applicants each and refined follow-up responses between rounds.</p>
                  <a className="reading-link" href={workflowTests} target="_blank" rel="noopener">
                    Read the workflow test <ArrowUpRight size={16} aria-hidden="true" />
                  </a>
                </details>
              </div>}
              <a className="eng-only reading-link" href="#decisions">Engineering decisions <ArrowRight size={16} aria-hidden="true" /></a>
            </div>
            <div className="story-demo" id={study.flagship ? 'walkthrough' : undefined}>
              <ProjectDemo kind={study.figure} />
              {study.flagship && <Walkthrough />}
              {study.figure === 'match' && <details id="clues" className="proof-details">
                <summary>Why this match?</summary>
                <p><strong>Library</strong> · “Navy school bag” matches the place and type of item. The finder can check the private clue, a star keyring.</p>
                <p><strong>Gym</strong> · “Blue backpack” matches the wording but conflicts with the location.</p>
                <p>A score below 45 out of 100 stops an automatic request. A suggestion still needs finder approval, and pickup is recorded separately.</p>
                <a className="reading-link js-only" href="#decisions" onClick={() => setView('engineer')}>See the matching rules <ArrowRight size={16} aria-hidden="true" /></a>
              </details>}
            </div>
            <dl className="meta-list case-meta">
              {!study.flagship && <div>
                <dt>Role</dt>
                <dd>{study.role}</dd>
              </div>}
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
          </div>
          {!study.flagship && <dl className="tldr tldr-wide case-tldr">
            {study.tldr.map((item) => (
              <div key={item.label}>
                <dt>{item.label}</dt>
                <dd>{item.text}</dd>
              </div>
            ))}
          </dl>}
        </header>

        <div className={'wrap case-visual case-visual-' + study.figure + (study.figure === 'match' ? ' eng-only' : '')}>
          <ProjectFigure study={study} number={1} />
          {study.image && <Screenshot study={study} number={2} />}
        </div>

        <div className="wrap case-body">
          {study.sections.map((section) => (
            <section
              key={section.id}
              id={section.id}
              className={'case-sec' + (section.engineer ? ' eng-only' : '')}
              aria-labelledby={section.id + '-h'}
            >
              <h2 id={section.id + '-h'}>
                {section.title}
                {section.engineer && <span className="eng-tag">Engineer’s notes</span>}
              </h2>
              <div className="prose">{section.body}</div>
            </section>
          ))}

          {hasEngineerNotes && (
            <aside className="recruiter-only engineer-hint">
              <Code2 size={18} aria-hidden="true" />
              <p>
                <strong>There’s more for engineers.</strong> Key decisions, trade-offs and
                architecture notes are in the Engineer view.
              </p>
              <button type="button" className="btn btn-line btn-small" onClick={() => setView('engineer')}>
                View as engineer
              </button>
            </aside>
          )}
        </div>

        <div className="wrap case-end">
          <div className="case-cta">
            <p className="case-cta-title">Questions about {study.name}?</p>
            <p>Ask about the code, design or decisions behind this project.</p>
            <div className="case-cta-actions">
              <a className="btn btn-ink js-only" id={'ask-' + study.slug} href={href('/#contact')}
                onClick={e => { if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) show(study.name) }}>
                Ask about {study.name} <ArrowRight size={16} aria-hidden="true" />
              </a>
              <a className="btn btn-line" href={'mailto:' + profile.email + '?subject=' + encodeURIComponent('About ' + study.name)}>
                Email me
              </a>
              <ResumeLink className="btn btn-quiet">
                <FileText size={16} aria-hidden="true" /> Résumé
              </ResumeLink>
            </div>
          </div>
          <a className="next-case" href={href('/work/' + next.slug)}>
            <span className="next-label">Next case study</span>
            <span className="next-name">
              {next.name} <ArrowRight size={22} aria-hidden="true" />
            </span>
            <span className="next-one">{next.oneLiner}</span>
          </a>
        </div>
    </article>
  )
}
