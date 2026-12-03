import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from '../../lib/hooks'

// Diagram, not a screenshot: a university-wide timetable (every section) next to
// what CampusOS shows one student (their section, their electives, next class).

const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']
const slots = ['9:00', '10:00', '11:00', '12:00', '2:00', '3:00']
const yours = new Set(['0-0', '0-2', '1-1', '1-4', '2-0', '2-3', '3-1', '3-5', '4-0', '4-2'])
const electives = new Set(['1-4', '3-5'])
const next = '2-3'

// Deterministic "busy" pattern so server and client render the same thing.
function sections(day: number, slot: number) {
  const seed = (day * 7 + slot * 13) % 5
  return 2 + (seed % 3)
}

export default function CampusGrid({ number }: { number: number }) {
  const [mode, setMode] = useState<'all' | 'yours'>('yours')
  const reduce = useReducedMotion()
  const ref = useRef<HTMLElement>(null)
  const played = useRef(false)

  useEffect(() => {
    const element = ref.current
    if (!element || reduce) return
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || played.current) return
        played.current = true
        setMode('all')
        window.setTimeout(() => setMode('yours'), 1100)
      },
      { threshold: 0.5 },
    )
    io.observe(element)
    return () => io.disconnect()
  }, [reduce])

  const cw = 92
  const ch = 40
  const left = 46
  const top = 26
  return (
    <figure ref={ref} className="fig campus" data-mode={mode}>
      <div className="fig-plate">
        <div className="campus-toggle" role="radiogroup" aria-label="Timetable view">
          <button type="button" role="radio" aria-checked={mode === 'all'} onClick={() => setMode('all')}>
            Every section
          </button>
          <button type="button" role="radio" aria-checked={mode === 'yours'} onClick={() => setMode('yours')}>
            Your week
          </button>
        </div>
        <svg viewBox={`0 0 ${left + cw * 5 + 4} ${top + ch * 6 + 4}`} role="img" aria-label={mode === 'all' ? 'A busy timetable with every section’s classes in every slot.' : 'The same week reduced to one student’s ten classes, two electives and the next class highlighted.'}>
          {days.map((d, i) => (
            <text key={d} x={left + cw * i + cw / 2} y={16} className="campus-axis" textAnchor="middle">
              {d}
            </text>
          ))}
          {slots.map((s, j) => (
            <text key={s} x={left - 10} y={top + ch * j + ch / 2 + 4} className="campus-axis" textAnchor="end">
              {s}
            </text>
          ))}
          {days.map((_, i) =>
            slots.map((__, j) => {
              const key = `${i}-${j}`
              const x = left + cw * i
              const y = top + ch * j
              const count = sections(i, j)
              const mine = yours.has(key)
              return (
                <g key={key}>
                  <rect className="campus-cell" x={x + 2} y={y + 2} width={cw - 4} height={ch - 4} rx="3" />
                  {Array.from({ length: count }, (_, k) => (
                    <rect
                      key={k}
                      className="campus-section"
                      x={x + 7 + k * ((cw - 14) / count)}
                      y={y + 8}
                      width={(cw - 14) / count - 4}
                      height={ch - 16}
                      rx="2"
                    />
                  ))}
                  {mine && (
                    <rect
                      className={
                        'campus-mine' + (electives.has(key) ? ' is-elective' : '') + (key === next ? ' is-next' : '')
                      }
                      x={x + 5}
                      y={y + 5}
                      width={cw - 10}
                      height={ch - 10}
                      rx="3"
                    />
                  )}
                  {mine && key === next && (
                    <text className="campus-next" x={x + cw / 2} y={y + ch / 2 + 4} textAnchor="middle">
                      Next class
                    </text>
                  )}
                </g>
              )
            }),
          )}
        </svg>
        <ul className="campus-legend" aria-label="Legend">
          <li><span className="swatch swatch-all" /> Every section</li>
          <li><span className="swatch swatch-mine" /> Your section</li>
          <li><span className="swatch swatch-elective" /> Your electives</li>
          <li><span className="swatch swatch-next" /> Next class</li>
        </ul>
      </div>
      <figcaption>
        <span className="fig-num">Fig. {number}</span> From every section’s timetable to one student’s week. Diagram of the CampusOS schedule flow.
      </figcaption>
    </figure>
  )
}
