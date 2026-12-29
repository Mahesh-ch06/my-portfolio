import { Check, MapPin, ShieldCheck } from 'lucide-react'
import Player from './Player'

function Bag({ navy = false }: { navy?: boolean }) {
  const dark = navy ? '#1b3057' : '#244eac'
  const mid = navy ? '#294770' : '#497aea'
  const light = navy ? '#496593' : '#7da5ff'
  return (
    <svg className="satchel" viewBox="0 0 118 104" aria-hidden="true" fill="none" strokeLinejoin="round" strokeLinecap="round">
      <ellipse cx="59" cy="95" rx="38" ry="4" fill="#352a2614" />
      <path d="M49 16Q49 1 59 4Q69 3 69 16" stroke={dark} strokeWidth="5" />
      <path d="M30 34Q16 35 19 78M88 34Q102 35 99 78" stroke={dark} strokeWidth="7" />
      <path d="M25 58Q15 56 15 65L16 84Q16 90 26 89M93 58Q103 56 103 65L102 84Q102 90 92 89" fill={light} stroke={dark} strokeWidth="2" />
      <path d="M25 47Q25 11 59 11Q93 11 93 47V84Q93 95 82 95H36Q25 95 25 84Z" fill={mid} stroke={dark} strokeWidth="2" />
      <path d="M33 47Q33 18 59 18Q85 18 85 47" stroke={dark} strokeWidth="3" />
      <path d="M34 42Q36 20 59 20Q80 20 84 40" stroke={light} strokeWidth="1.5" />
      <path d="M27 86Q65 90 91 76V86Q91 94 79 94H38Q27 94 27 86" fill={dark} />
      <path d="M85 39v8" stroke="#ffd494" strokeWidth="3" />
      {navy ? <path d="M50 37L59 29L68 37L59 45Z" fill="#f5bc72" /> :
        <path d="M48 34H70V41H48Z" fill="#e1edff" />}
      <rect x="34" y="52" width="50" height="33" rx="9" fill={light} stroke={dark} strokeWidth="2" />
      <path d="M36 63H82" stroke={dark} strokeWidth="2.5" />
      <path d="M42 63v7" stroke="#fae9cb" strokeWidth="2.5" />
      {navy && <g className="keyring">
        <path d="M67 62Q71 48 89 57L96 67" stroke="#f0ac2a" strokeWidth="3" />
        <path d="M96 56L101 67L113 68L104 76L106 88L96 82L85 88L87 76L79 68L91 67Z"
          stroke="#965010" strokeWidth="2" fill="#ffd864" />
      </g>}
    </svg>
  )
}

const captions = [
  ['Lost near the library', 'Two blue bags were found on campus.'],
  ['A possible match', 'The library bag matches both the item and the location.'],
  ['A clue inside the pocket', 'The finder checks for the star keyring the owner described.'],
  ['Claim approved', 'The finder confirmed the star. Pickup is still pending.'],
]

export default function Match() {
  return (
    <Player name="UniSync" label="Sample match" card="item-match" scenes={['Compare', 'See proof', 'Review', 'Reset']}>
      {step => (
        <>
          <div className="report-copy" key={step}>
            <strong>{captions[step][0]}</strong>
            <p>{captions[step][1]}</p>
          </div>
          <div className="item-reports">
            <div className="found-bag library">
              <Bag navy />
              <span><MapPin size={13} aria-hidden="true" /> Library</span>
              {step > 0 && <i aria-hidden="true">{step === 3 ? <ShieldCheck size={18} /> : <Check size={15} />}</i>}
            </div>
            <div className="found-bag gym"><Bag /><span><MapPin size={13} aria-hidden="true" /> Gym</span></div>
          </div>
        </>
      )}
    </Player>
  )
}
