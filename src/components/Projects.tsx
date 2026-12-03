import { useRef, useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  ChevronRight,
  Cpu,
  Github,
  MapPin,
  Plus,
  X,
} from 'lucide-react'
import { moreWork, projects } from '../data/profile'
import buddyScreen from '../assets/sru-buddy.webp'

const symbols = {
  buddy: Cpu,
  campusos: CalendarDays,
  club: BookOpen,
  unisyntx: MapPin,
}
type Project = (typeof projects)[number]
function ProjectLinks({ project }: { project: Project }) {
  return (
    <div className="actions">
      {project.demo && (
        <a className="btn primary" href={project.demo}>
          Open live demo <ArrowUpRight size={15} />
        </a>
      )}
      {project.source && (
        <a className="text-link" href={project.source}>
          <Github size={16} /> Source code
        </a>
      )}
      {project.notes && (
        <a className="text-link" href={project.notes}>
          Public project notes <ArrowUpRight size={16} />
        </a>
      )}
    </div>
  )
}

export default function Projects() {
  const [category, setCategory] = useState('All work')
  const [selected, setSelected] = useState(projects[0])
  const dialog = useRef<HTMLDialogElement>(null)
  const visible = projects.filter(
    (p) => category === 'All work' || p.category === category,
  )
  function filter(value: string) {
    setCategory(value)
    if (value !== 'All work')
      setSelected(projects.find((p) => p.category === value) || projects[0])
  }
  return (
    <section id="projects" className="section work-section">
      <div className="section-head">
        <div>
          <p className="kicker">
            <span className="dash" /> Engineering casebook
          </p>
          <h2>
            Selected work<span>.</span>
          </h2>
        </div>
        <select
          className="work-filter"
          aria-label="Filter selected work"
          value={category}
          onChange={(e) => filter(e.target.value)}
        >
          {['All work', ...new Set(projects.map((p) => p.category))].map(
            (c) => (
              <option key={c}>{c}</option>
            ),
          )}
        </select>
      </div>
      <div className="casebook">
        <div
          className="case-index"
          role="group"
          aria-label="Choose a case study"
        >
          {visible.map((p) => {
            const Icon = symbols[p.id as keyof typeof symbols]
            return (
              <button
                key={p.id}
                aria-pressed={p.id === selected.id}
                onClick={() => setSelected(p)}
              >
                <Icon size={19} strokeWidth={1.5} />
                <span>
                  <small>{p.category}</small>
                  <b>{p.name}</b>
                </span>
                <ChevronRight size={17} />
              </button>
            )
          })}
        </div>
        <article
          className="case-preview"
          aria-label={selected.name + ' overview'}
        >
          <div className="case-byline">
            <span>{selected.name}</span>
            <span>{selected.category}</span>
          </div>
          <h3>“{selected.question}”</h3>
          <p>{selected.description}</p>
          <ol className="flow" aria-label="Technical workflow">
            {selected.architecture.map((stage, i) => (
              <li key={stage}>
                {i > 0 && <ChevronRight size={12} />} {stage}
              </li>
            ))}
          </ol>
          <button
            className="read-case"
            onClick={() => dialog.current?.showModal()}
          >
            Read the case study <ArrowRight size={16} />
          </button>
        </article>
      </div>
      <details className="archive">
        <summary>
          More projects <span className="count">{moreWork.length}</span>
          <Plus size={18} />
        </summary>
        {moreWork.map((p) => (
          <article className="archive-row" key={p.name}>
            <h3>
              {p.url ? (
                <a href={p.url}>
                  {p.name}
                  <ArrowUpRight size={14} />
                </a>
              ) : (
                p.name
              )}
            </h3>
            <p>{p.detail}</p>
          </article>
        ))}
      </details>
      <dialog
        ref={dialog}
        className="case-dialog"
        aria-labelledby="case-title"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current?.close()
        }}
      >
        <div className="case-inner">
          <button
            className="icon close"
            aria-label="Close project details"
            onClick={() => dialog.current?.close()}
          >
            <X size={18} />
          </button>
          <div className="case-copy">
            <p className="kicker">{selected.category}</p>
            <h2 id="case-title">{selected.name}</h2>
            <p>{selected.description}</p>
            <h3>The problem</h3>
            <p>{selected.problem}</p>
            <h3>My contribution</h3>
            <p>{selected.contribution}</p>
            <h3>{selected.id === 'buddy' ? 'Evaluation' : 'How it works'}</h3>
            <p>{selected.evidence}</p>
            <div className="tags">
              {selected.tags.map((tag) => (
                <span key={tag}>{tag}</span>
              ))}
            </div>
            <ProjectLinks project={selected} />
            {selected.id === 'buddy' && (
              <details className="archive">
                <summary>
                  View the admissions interface
                  <Plus size={16} />
                </summary>
                <img
                  className="case-image"
                  loading="lazy"
                  src={buddyScreen}
                  width="440"
                  height="672"
                  alt="SRU Buddy interface with scholarship and programme shortcuts"
                />
              </details>
            )}
          </div>
        </div>
      </dialog>
    </section>
  )
}
