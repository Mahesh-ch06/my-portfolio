import { Code2, Megaphone, PenTool, Users } from 'lucide-react'
import Player from './Player'

const teams = [
  { label: 'Technical', icon: Code2, task: 'Preparing the session', detail: 'I helped the technical team plan the workshop.' },
  { label: 'Design', icon: PenTool, task: 'Designing the poster', detail: 'We turned the workshop details into a poster.' },
  { label: 'Outreach', icon: Megaphone, task: 'Inviting students', detail: 'We invited students and collected sign-ups.' },
  { label: 'Event day', icon: Users, task: 'Welcoming students', detail: 'I tracked attendance separately from sign-ups.' },
]

export default function Teamwork() {
  return (
    <Player name="Leadership" label="Workshop example" card="teamwork"
      scenes={['Design', 'Outreach', 'Event day', 'Reset']}>
      {(step, select) => (
        <>
          <div className="team-map">
            <svg viewBox="0 0 300 68" preserveAspectRatio="none" fill="none" aria-hidden="true">
              {['M50 0C50 55 150 15 150 68', 'M150 0V68', 'M250 0C250 55 150 15 150 68'].map((d, i) =>
                <g key={d}>
                  <path d={d} stroke="#e4deef" strokeWidth="2" />
                  <path d={d} className={step >= i ? 'drawn' : ''} pathLength="1" stroke="#8556d2" strokeWidth="2.5" />
                </g>)}
            </svg>
            {teams.map(({ label, icon: Icon }, i) => (
              <div key={label} className="team-node" data-active={step === i}>
                <span><Icon size={20} aria-hidden="true" /></span>
                {label}
                <button type="button" className="js-only" aria-label={label}
                  aria-pressed={step === i} onClick={() => select(i)} />
              </div>
            ))}
          </div>
          <div className="report-copy" key={step}>
            <strong>{teams[step].task}</strong>
            <p>{teams[step].detail}</p>
          </div>
        </>
      )}
    </Player>
  )
}
