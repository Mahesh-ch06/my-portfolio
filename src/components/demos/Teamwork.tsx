import { ClipboardCheck, Code2, MailOpen, Megaphone, PenTool, Users } from 'lucide-react'
import Player, { DemoHeader } from './Player'

const teams = [
  { label: 'Technical', icon: Code2, task: 'Plan the session', detail: 'I worked with the technical team to outline a hands-on workshop.' },
  { label: 'Design', icon: PenTool, task: 'Design the poster', detail: 'Our designers turned the outline into a poster students could recognise.' },
  { label: 'Outreach', icon: Megaphone, task: 'Invite students', detail: 'We shared the invitation and opened registration.' },
  { label: 'Event day', icon: Users, task: 'Welcome students', detail: 'I tracked who checked in separately from who signed up.' },
]

function Workshop({ step }: { step: number }) {
  return (
    <div className="workshop-pass" aria-hidden="true">
      <div className="pass-poster">
        <svg viewBox="0 0 84 84" fill="none">
          {Array.from({ length: 12 }, (_, i) => (
            <path key={i} d="M42 6V24" strokeWidth="10" stroke={i % 2 ? '#ffb753' : '#ffdd87'}
              transform={'rotate(' + i * 30 + ' 42 42)'} />
          ))}
          <circle cx="42" cy="42" r="10" fill="#fff0c4" />
        </svg>
        <div><span>AI &amp; ML CLUB</span><b>Workshop</b></div>
      </div>
      <div className="pass-stub">
        {step === 0 && <Code2 size={28} />}
        {step === 1 && <PenTool size={25} />}
        {step === 2 && <MailOpen size={27} />}
        {step === 3 && <ClipboardCheck size={27} />}
        <span>{['Outline', 'Poster', 'Sign-up', 'Check-in'][step]}</span>
      </div>
    </div>
  )
}

export default function Teamwork() {
  return (
    <Player name="Leadership" card="teamwork" actions={['Design', 'Outreach', 'Event day']}>
      {(step, choose) => (
        <>
          <DemoHeader label="Workshop example">Behind the event</DemoHeader>
          <div className="team-map">
            <div className="team-stages" role="group" aria-label="Workshop stages">
              {teams.map(({ label, icon: Icon }, i) => (
                <button className="team-node" type="button" key={label}
                  data-reached={step >= i} aria-pressed={step === i} onClick={() => choose(i)}>
                  <span><Icon size={18} aria-hidden="true" /></span>{label}
                </button>
              ))}
            </div>
            <Workshop step={step} />
            <div className="team-copy" key={step}>
              <strong>{teams[step].task}</strong><p>{teams[step].detail}</p>
            </div>
          </div>
        </>
      )}
    </Player>
  )
}
