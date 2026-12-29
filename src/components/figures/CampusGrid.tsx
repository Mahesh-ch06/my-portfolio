import { monday, time, useSchedule } from '../../contexts/Schedule'
import Choices from '../Choices'
import { usePlayback } from '../../lib/playback'

// Diagram, not a screenshot: a university-wide timetable (every section) next to
// what CampusOS shows one student (their section, their electives, next class).

const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']
const slots = ['9:00', '10:00', '11:00', '12:00', '2:00', '3:00']
const yours = new Set(['0-1', '0-2', '0-3', '1-1', '1-4', '2-0', '2-3', '3-1', '4-0', '4-2'])
const electives = new Set(['0-1', '1-4'])

// Deterministic "busy" pattern so server and client render the same thing.
function sections(day: number, slot: number) {
  const seed = (day * 7 + slot * 13) % 5
  return 2 + (seed % 3)
}

export default function CampusGrid({ number }: { number: number }) {
  const { ref, playing, visible, manual, step, select } = usePlayback<HTMLElement>(2, 1550)
  // Start with a useful static week. The first view briefly reveals the full grid.
  const mode = (manual ? step === 0 : playing && visible) ? 'all' : 'yours'
  const { elective, step: timeStep } = useSchedule()
  const { now, next: lesson, timetable } = monday(elective, timeStep)
  const next = lesson && '0-' + (lesson.start / 60 - 9)
  const cw = 92
  const ch = 40
  const left = 46
  const top = 26
  return (
    <figure ref={ref} className="fig campus" data-mode={mode}>
      <div className="fig-plate">
        <Choices className="campus-toggle" label="Timetable view" selected={mode === 'all' ? 0 : 1}
          options={['Every section', 'Your week']} onSelect={select} />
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
                  {key === '0-1' && key !== next && (
                    <text className="elective-room" x={x + cw / 2} y={y + ch / 2 + 4} textAnchor="middle">
                      {timetable[0].room}
                    </text>
                  )}
                  {mine && key === next && (
                    <text className="campus-next" x={x + cw / 2} y={y + ch / 2 + 4} textAnchor="middle">
                      Next · {lesson?.room}
                    </text>
                  )}
                </g>
              )
            }),
          )}
        </svg>
        <p className="week-note">
          Monday · {time(now)} · {timetable[0].name} in {timetable[0].room}
          {lesson && <strong>Next · {lesson.name} in {lesson.room} at {time(lesson.start)}</strong>}
        </p>
        <ul className="campus-legend" aria-label="Legend">
          <li><span className="swatch swatch-all" /> Every section</li>
          <li><span className="swatch swatch-mine" /> Your section</li>
          <li><span className="swatch swatch-elective" /> Your electives</li>
          <li><span className="swatch swatch-next" /> Next class</li>
        </ul>
      </div>
      <figcaption>
        <span className="fig-num">Fig. {number}</span> Diagram: how CampusOS narrows the full timetable down to one student’s week.
      </figcaption>
    </figure>
  )
}
