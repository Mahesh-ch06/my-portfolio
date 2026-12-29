import { useId, useState } from 'react'
import { CheckCircle2, MapPin, ShieldCheck } from 'lucide-react'
import Player, { DemoHeader } from './Player'

// Separate layers let the pull slide along the zip before the keyring swings out.
function Bag({ navy = false }: { navy?: boolean }) {
  const id = useId()
  const dark = navy ? '#142846' : '#255890'
  const mid = navy ? '#385987' : '#519ee4'
  const light = navy ? '#7d97bc' : '#b4e0ff'
  return (
    <svg className="satchel" viewBox="0 0 124 110" aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <defs>
        <linearGradient id={id} x2=".25" y2="1">
          <stop stopColor={light}/><stop offset=".22" stopColor={mid}/><stop offset=".75" stopColor={mid}/>
          <stop offset="1" stopColor={dark}/>
        </linearGradient>
      </defs>
      <ellipse cx="59" cy="99" rx="43" ry="5" fill="#2d20321a"/>
      <path d="M48 17Q48 3 59 4Q70 3 70 17M30 30Q9 27 18 86M88 30Q109 27 100 86" stroke={dark} strokeWidth="6"/>
      <path d="M30 56L12 60L14 86Q14 91 28 91M88 56L106 60L104 86Q104 91 90 91" fill={mid} stroke={dark} strokeWidth="2"/>
      <path d="M12 60L25 58M106 60L93 58" stroke={light} strokeWidth="3"/>
      <rect x="23" y="12" width="72" height="85" rx="24" fill={dark}/>
      <path d="M23 48Q23 12 59 12T95 48V86Q95 97 82 97H36Q23 97 23 86Z" fill={'url(#' + id + ')'} stroke={dark} strokeWidth="2"/>
      <path d="M29 46Q29 19 59 19Q89 19 89 46" stroke={dark} strokeWidth="3"/>
      <path d="M30 46Q30 21 59 21Q88 21 88 46" stroke={light} strokeDasharray="1 3"/>
      <path d="M89 39v9" stroke="#ffcc90" strokeWidth="3"/>
      {navy ? <path d="M49 37L59 28L69 37L59 46Z" fill="#ffb260" stroke="#ffe6c4" /> :
        <rect x="47" y="33" width="24" height="8" rx="3" fill="#ebf8ff"/>}
      <rect x="31" y="52" width="56" height="36" rx="9" fill={'url(#' + id + ')'} stroke={dark} strokeWidth="1.5"/>
      <path d="M33 63H85" stroke={dark} strokeWidth="4"/>
      <path d="M34 63H84" stroke="#ffedcc" strokeWidth="1.6" strokeDasharray="1 2"/>
      <path d="M40 79H49" stroke="#f6c478" strokeWidth="3"/>
      <path className={navy ? 'zip-pull' : undefined} d="M78 62v8" stroke="#ffbc69" strokeWidth="4"/>
      {navy && <g className="keyring">
        <path d="M62 63Q76 53 92 69" stroke="#f2a328" strokeWidth="3"/>
        <circle cx="92" cy="69" r="5" stroke="#f7b021" strokeWidth="3"/>
        <path d="M92 70L98 81L110 83L101 92L103 104L92 98L81 104L83 92L74 83L86 81Z"
          stroke="#ab6116" strokeWidth="1.6" fill="#ffd759"/>
        <path d="M81 85l8-1 3-7" stroke="#fff4c7" strokeWidth="2.5"/>
      </g>}
    </svg>
  )
}

const captions = [
  ['Lost near the library', 'Which report fits a blue backpack? Pick a bag.'],
  ['A possible match', '“Navy school bag” is worded differently, but the location fits.'],
  ['A private clue', 'The owner described a star keyring. The finder checks the front pocket.'],
  ['Claim approved', 'The finder confirmed the star. Pickup is still pending.'],
]
const mismatch = ['Same words, different place', 'This bag was found at the gym. Try the one from the library.']

export default function Match() {
  const [wrong, setWrong] = useState(false)
  return (
    <Player name="UniSync" card="item-match" actions={['Compare', 'Check clue', 'Approve']}
      onAdvance={() => setWrong(false)}>
      {(step, choose) => {
        const [title, note] = wrong ? mismatch : captions[step]
        return (
          <>
            <DemoHeader label="Sample claim">Lost &amp; found</DemoHeader>
            <div className="lost-board" data-choice={wrong ? 'gym' : step ? 'library' : 'none'}>
              <div className="match-copy" key={title}>
                <strong>{step === 3 && <ShieldCheck size={19} aria-hidden="true" />}{title}</strong>
                <p>{note}</p>
              </div>
              <div className="item-reports">
                {['Library', 'Gym'].map((place, i) => {
                  const active = i === 0 ? step > 0 : wrong
                  return (
                    <button className={'found-bag ' + place.toLowerCase()} type="button" key={place}
                      aria-pressed={active} onClick={() => { setWrong(i === 1); choose(i === 0 ? 1 : 0) }}>
                      <Bag navy={!i} />
                      <strong>{i ? 'Blue backpack' : 'Navy school bag'}</strong>
                      <span><MapPin size={13} aria-hidden="true" />{place}</span>
                      {active && !i && <CheckCircle2 size={19} className="bag-check" aria-hidden="true" />}
                    </button>
                  )
                })}
              </div>
            </div>
          </>
        )
      }}
    </Player>
  )
}
