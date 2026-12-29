import { useState } from 'react'
import { Check, ArrowRight } from 'lucide-react'
import Choices from '../Choices'
import Player, { DemoHeader } from './Player'

// Example Monday in minutes from midnight, independent of the viewer's time zone.
const times = [590, 625, 655, 690]
const electives = ['Robotics', 'Data science']
const lessons = [
  { start: 600, end: 650, name: electives[0], room: 'Lab A' },
  { start: 600, end: 650, name: electives[1], room: 'Lab B' },
  { start: 660, end: 710, name: 'Networks', room: 'C12' },
  { start: 720, end: 770, name: 'Databases', room: 'C08' },
]

function time(minutes: number) {
  return String(Math.floor(minutes / 60)).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0')
}

function Clock({ minutes }: { minutes: number }) {
  return (
    <svg className="school-clock" viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="24" r="22" fill="#e7f8f1" stroke="#aedccd" />
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} d="M24 5v3" stroke="#277e6c" strokeWidth="1.5" transform={`rotate(${i * 30} 24 24)`} />
      ))}
      <path d="M24 24V14" stroke="#112d2b" strokeWidth="3" strokeLinecap="round"
        style={{ transform: `rotate(${minutes / 2}deg)` }} />
      <path d="M24 26V9" stroke="#08765f" strokeWidth="2" strokeLinecap="round"
        style={{ transform: `rotate(${minutes * 6}deg)` }} />
      <circle cx="24" cy="24" r="2.3" fill="#083e31" />
    </svg>
  )
}

export default function Schedule() {
  const [elective, setElective] = useState(0)
  const timetable = lessons.filter(({ name }) => !electives.includes(name) || name === electives[elective])
  return (
    <Player name="CampusOS" card="timetable" actions={['Go to class', 'Take a break', 'Next class']}>
      {(step, choose) => {
        const now = times[step]
        const next = timetable.find(lesson => lesson.start > now)
        const current = timetable.find(lesson => lesson.start <= now && now < lesson.end)
        return (
          <>
            <DemoHeader label="Sample Monday">
              <div className="day-head"><Clock minutes={now} />
                <time key={now} dateTime={time(now)}>{time(now)}</time>
              </div>
            </DemoHeader>
            <div className="agenda">
              <div className="up-next" key={now + '-' + elective}>
                <strong>{current ? current.name + ' now' : step === 2 ? 'On a break' : 'Class starts soon'}</strong>
                {next && <span><ArrowRight size={15} aria-hidden="true" /> {next.room} in {next.start - now} min</span>}
              </div>
              <div className="pick-elective js-only">
                <span>Elective</span>
                <Choices className="elective-switch" label="Choose an elective" options={electives}
                  selected={elective} onSelect={i => { setElective(i); choose(step) }} />
              </div>
              <ul className="schedule-list" aria-label="Monday classes">
                {timetable.map(lesson => {
                  const done = lesson.end <= now
                  const isNow = lesson === current
                  return (
                    <li key={lesson.start} aria-current={isNow ? 'time' : undefined}
                      className={done ? 'past' : isNow ? 'current' : lesson === next ? 'next' : ''}>
                      <span>{time(lesson.start)}</span>
                      <i aria-hidden="true">{done && <Check size={12} strokeWidth={3} />}</i>
                      <strong key={lesson.name}>{lesson.name}</strong>
                      {isNow && <span className="now">Now</span>}
                      {done && <span className="visually-hidden">Finished</span>}
                      <span className="room" key={lesson.room}>{lesson.room}</span>
                    </li>
                  )
                })}
              </ul>
            </div>
          </>
        )
      }}
    </Player>
  )
}
