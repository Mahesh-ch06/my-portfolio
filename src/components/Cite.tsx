import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { ArrowUpRight } from 'lucide-react'
import { profile } from '../content/profile'
import { sources, type SourceId } from '../content/sources'
import { ResumeLink } from './ResumeViewer'

// Evidence footnotes: a numbered marker beside a claim opens the source that
// verifies it. Numbers come from the page's ordered source list.

const ScopeContext = createContext<SourceId[]>([])

export function SourcesScope({ ids, children }: { ids: SourceId[]; children: ReactNode }) {
  return <ScopeContext.Provider value={ids}>{children}</ScopeContext.Provider>
}

export function Cite({ id }: { id: SourceId }) {
  const ids = useContext(ScopeContext)
  const number = ids.indexOf(id) + 1
  const source = sources[id]
  const [open, setOpen] = useState(false)
  const [shift, setShift] = useState(0)
  const cardId = useId()
  const wrap = useRef<HTMLSpanElement>(null)
  const card = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (!open) return
    const rect = card.current?.getBoundingClientRect()
    if (rect && window.innerWidth > 640) {
      const overflowRight = rect.right - (window.innerWidth - 16)
      const overflowLeft = 16 - rect.left
      if (overflowRight > 0) setShift(-overflowRight)
      else if (overflowLeft > 0) setShift(overflowLeft)
    }
    const onPointer = (event: PointerEvent) => {
      if (!wrap.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      wrap.current?.querySelector('button')?.focus()
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const label = number ? String(number) : '↗'
  return (
    <span className="cite" ref={wrap}>
      <button
        type="button"
        className="cite-mark"
        aria-expanded={open}
        aria-controls={cardId}
        aria-label={`${label}: source, ${source.title}`}
        onClick={() => {
          setShift(0)
          setOpen(!open)
        }}
      >
        {label}
      </button>
      <span
        id={cardId}
        ref={card}
        className="cite-card"
        hidden={!open}
        style={shift ? { marginLeft: shift } : undefined}
      >
        <span className="cite-kind">{source.kind}</span>
        <span className="cite-title">{source.title}</span>
        <span className="cite-detail">{source.detail}</span>
        {source.href === profile.resume ? (
          <ResumeLink>View the résumé</ResumeLink>
        ) : (
          <a href={source.href} target="_blank" rel="noopener">
            Open source <ArrowUpRight size={14} aria-hidden="true" />
          </a>
        )}
      </span>
    </span>
  )
}

export function SourceList({
  ids,
  id = 'sources',
  collapsible = false,
}: {
  ids: SourceId[]
  id?: string
  /** Fold the list away behind a toggle; the numbered markers already open each source. */
  collapsible?: boolean
}) {
  const details = useRef<HTMLDetailsElement>(null)

  useEffect(() => {
    if (!collapsible) return
    // Printed pages cannot be expanded, so open the list for print.
    const open = () => details.current?.setAttribute('open', '')
    window.addEventListener('beforeprint', open)
    return () => window.removeEventListener('beforeprint', open)
  }, [collapsible])

  const list = (
    <ol>
      {ids.map((key) => {
        const source = sources[key]
        return (
          <li key={key}>
            <span className="sources-kind">{source.kind}</span>
            {source.href === profile.resume ? (
              <ResumeLink>{source.title}</ResumeLink>
            ) : (
              <a href={source.href} target="_blank" rel="noopener">
                {source.title}
                <ArrowUpRight size={14} aria-hidden="true" />
              </a>
            )}
            <span className="sources-detail">{source.detail}</span>
          </li>
        )
      })}
    </ol>
  )

  return (
    <section className="sources" aria-labelledby={id + '-title'}>
      <h2 id={id + '-title'} className="sources-title">
        Sources &amp; verification
      </h2>
      {collapsible ? (
        <details ref={details} className="sources-details">
          <summary>
            Show the {ids.length} sources behind the numbered notes
          </summary>
          {list}
        </details>
      ) : (
        list
      )}
    </section>
  )
}
