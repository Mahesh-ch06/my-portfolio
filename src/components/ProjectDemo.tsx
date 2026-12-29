import { useState } from 'react'
import type { FigureKind } from '../content/work'
import { ProjectIcon } from './ProjectMap'
import Schedule from './demos/Schedule'
import Match from './demos/Match'
import Teamwork from './demos/Teamwork'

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

export default function ProjectDemo({ kind }: { kind: FigureKind | 'club' }) {
  switch (kind) {
    case 'campus': return <Schedule />
    case 'match': return <Match />
    case 'club': return <Teamwork />
    case 'trace': return (
      <div className="demo">
        <span className="sample-label">Sample conversation</span>
        <Admissions />
      </div>
    )
  }
}
