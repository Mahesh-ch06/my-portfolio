import { useState } from 'react'
import { ArrowRight, Backpack, Check, ChevronRight, Ticket } from 'lucide-react'
import type { FigureKind } from '../content/work'
import { ProjectIcon } from './ProjectMap'

// Local, reversible examples. Nothing here connects to a production service.
const questions = [
  ['Fees', 'What would my first year cost?', 'Use the course, marks and fee policy to estimate tuition.'],
  ['Eligibility', 'Am I eligible for B.Tech CSE?', 'Check the applicant’s board and marks against the programme rules.'],
  ['Callback', 'Could I talk to a counsellor?', 'Pass the request to the counsellor workflow.'],
]

function Admissions() {
  const [index, select] = useState(0)
  return (
    <div className="example chat-example">
      <div className="sample-actions js-only" role="group" aria-label="Sample request">
        {questions.map(([name], i) => (
          <button type="button" key={name} aria-pressed={index === i} onClick={() => select(i)}>{name}</button>
        ))}
      </div>
      <div className="chat-turn" aria-live="polite">
        <p>{questions[index][1]}</p>
        <div><ProjectIcon kind="trace" /><p>{questions[index][2]}</p></div>
      </div>
    </div>
  )
}

const lessons = [
  ['09:00', 'Data structures', 'A'],
  ['10:00', 'Computer networks', 'B'],
  ['11:00', 'Machine learning', 'A'],
]
function Schedule() {
  const [mine, filter] = useState(true)
  return (
    <div className="example timetable">
      <div className="mini-head">
        <strong>Monday</strong>
        <button type="button" className="filter js-only" onClick={() => filter(!mine)} aria-pressed={mine}>
          <span>{mine && <Check size={12} aria-hidden="true" />}</span> Section A only
        </button>
      </div>
      <ul aria-live="polite">
        {lessons.filter(([, , section]) => !mine || section === 'A').map(([time, lesson, section]) => (
          <li key={time}><span>{time}</span><strong>{lesson}</strong><span>{section}</span></li>
        ))}
      </ul>
    </div>
  )
}

function EventPass() {
  const [registered, setRegistered] = useState(false)
  return (
    <div className="example pass">
      <div className="mini-head"><span><Ticket size={19} aria-hidden="true" /> AI &amp; ML Club</span><span>Workshop</span></div>
      <strong>Python bootcamp</strong>
      <div className="ticket-edge">
        <span role="status">{registered ? 'Sample recorded' : 'Registration open'}</span>
        <button type="button" className="js-only" onClick={() => setRegistered(!registered)}>
          {registered ? 'Reset' : 'Try sign-up'} <ArrowRight size={14} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

function Match() {
  const [paired, setPaired] = useState(false)
  return (
    <div className="example item-match">
      <div className="item-reports">
        <p><span>Lost</span><Backpack aria-hidden="true" size={32} /> Blue backpack</p>
        <p><span>Found</span><Backpack aria-hidden="true" size={32} /> Navy school bag</p>
      </div>
      <div className="mini-head">
        <span role="status">{paired ? 'Possible match' : 'Two reports'}</span>
        <button type="button" className="js-only" onClick={() => setPaired(!paired)}>
          {paired ? 'Reset' : 'Compare'}<ChevronRight size={15} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

const samples = { trace: Admissions, campus: Schedule, club: EventPass, match: Match }
export default function ProjectDemo({ kind }: { kind: FigureKind }) {
  const Sample = samples[kind]
  return (
    <div className="demo">
      <span className="sample-label">Example</span>
      <Sample />
    </div>
  )
}
