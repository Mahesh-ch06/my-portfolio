import { useState } from 'react'
import { Backpack, ChevronRight } from 'lucide-react'
import type { FigureKind } from '../content/work'
import { ProjectIcon } from './ProjectMap'
import Choices from './Choices'

// Fictional student, local examples. The marks follow the public workflow test.
const questions = [
  ['Scholarship', 'Could I get a scholarship?', 'I can use the 670 out of 1,000 you shared earlier. I’ll check the scholarship rules for B.Tech CSE.'],
  ['Fees', 'How much would my first year cost?', 'I’ll check the CSE fee schedule and use your marks to estimate the scholarship.'],
  ['Callback', 'Can someone call me?', 'I can pass that request to a counsellor. What number should they call?'],
]

function Admissions() {
  const [index, select] = useState(0)
  return (
    <div className="example chat-example">
      <p className="sample-context">Earlier in the conversation</p>
      <p className="sample-intro">“I scored 670/1,000 in MPC. I’m interested in B.Tech CSE.”</p>
      <div className="sample-actions js-only" role="group" aria-label="Ask a follow-up">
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

const electives = ['Robotics', 'Data science']
const lessons = [
  { time: '10:00', name: electives[0], room: 'Lab A' },
  { time: '10:00', name: electives[1], room: 'Lab B' },
  { time: '11:00', name: 'Networks', room: 'C12' },
]

function Schedule() {
  const [selected, select] = useState(0)
  const timetable = lessons.filter(({ name }) => !electives.includes(name) || name === electives[selected])
  return (
    <div className="example timetable">
      <div className="mini-head"><strong>Monday</strong><span>09:50</span></div>
      <Choices className="elective-switch js-only" label="Choose an elective" options={electives}
        selected={selected} onSelect={select} />
      <div aria-live="polite" aria-atomic="true">
        <p className="up-next">Next class in {timetable[0].room}</p>
        <ul>
          {timetable.map(({ time, name, room }) => (
            <li key={name}><span>{time}</span><strong>{name}</strong><span>{room}</span></li>
          ))}
        </ul>
      </div>
    </div>
  )
}

function Match() {
  const [compare, setCompare] = useState(false)
  return (
    <div className="example item-match">
      <p>Lost a blue bag near the library</p>
      <div className="item-reports">
        <p><span>Library</span><Backpack aria-hidden="true" size={32} /> Navy school bag</p>
        <p><span>Gym</span><Backpack aria-hidden="true" size={32} /> Blue backpack</p>
      </div>
      <div className="mini-head">
        <span role="status">{compare ? 'Library bag first. The finder checks your proof.' : 'Two found items'}</span>
        <button type="button" className="js-only" onClick={() => setCompare(!compare)}>
          {compare ? 'Reset' : 'Compare'}<ChevronRight size={15} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

const samples = { trace: Admissions, campus: Schedule, match: Match }
export default function ProjectDemo({ kind }: { kind: FigureKind }) {
  const Sample = samples[kind]
  return (
    <div className="demo">
      <span className="sample-label">{kind === 'trace' ? 'Sample conversation' : 'Example'}</span>
      <Sample />
    </div>
  )
}
