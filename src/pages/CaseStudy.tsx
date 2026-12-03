import { ArrowLeft, ArrowRight, ArrowUpRight, Code2, FileText } from 'lucide-react'
import { SourceList, SourcesScope } from '../components/Cite'
import CopyEmail from '../components/CopyEmail'
import ProjectFigure, { Screenshot } from '../components/ProjectFigure'
import { ResumeLink } from '../components/ResumeViewer'
import { profile } from '../content/profile'
import { work, type CaseStudy } from '../content/work'
import { href } from '../lib/router'
import { useView } from '../lib/view'

export default function CaseStudyPage({ study }: { study: CaseStudy }) {
  const { setView } = useView()
  const position = work.findIndex((w) => w.slug === study.slug)
  const next = work[(position + 1) % work.length]
  const hasEngineerNotes = study.sections.some((s) => s.engineer)

  return (
    <SourcesScope ids={study.sources}>
      <article className="case" aria-labelledby="case-title">
        <header className="case-hero wrap">
          <div className="case-hero-main">
            <a className="back-link" href={href('/#work')}>
              <ArrowLeft size={15} aria-hidden="true" /> All work
            </a>
            <p className="case-kicker">
              <span>Case study {study.index}</span> {study.kicker}
            </p>
            <h1 id="case-title" className="case-title">
              {study.name}
            </h1>
            <p className="case-one">{study.oneLiner}</p>
            <dl className="meta-list case-meta">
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
            {study.links.length > 0 && (
              <div className="case-links">
                {study.links.map((link, i) => (
                  <a
                    key={link.href}
                    className={i === 0 ? 'btn btn-ink' : 'btn btn-line'}
                    href={link.href}
                    target="_blank"
                    rel="noopener"
                  >
                    {link.label} <ArrowUpRight size={15} aria-hidden="true" />
                  </a>
                ))}
              </div>
            )}
          </div>
          <dl className="tldr tldr-wide case-tldr">
            {study.tldr.map((item) => (
              <div key={item.label}>
                <dt>{item.label}</dt>
                <dd>{item.text}</dd>
              </div>
            ))}
          </dl>
        </header>

        <div className={'wrap case-visual case-visual-' + study.figure}>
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

          <SourceList ids={study.sources} id={'sources-' + study.slug} />
        </div>

        <div className="wrap case-end">
          <div className="case-cta">
            <p className="case-cta-title">Want the detail behind {study.name}?</p>
            <p>I’m happy to walk through the architecture, the trade-offs and what I’d change next.</p>
            <div className="case-cta-actions">
              <a className="btn btn-ink" href={'mailto:' + profile.email + '?subject=' + encodeURIComponent('About ' + study.name)}>
                Email me
              </a>
              <CopyEmail className="btn btn-line" />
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
    </SourcesScope>
  )
}
