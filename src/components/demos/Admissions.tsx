import { useRef, useState } from 'react'
import { useIsoLayoutEffect } from '../../lib/hooks'
import { Check, MessagesSquare, BookmarkCheck, CornerDownRight } from 'lucide-react'
import Player, { DemoHeader } from './Player'

const followUps = [
  { topic: 'Scholarship', ask: 'Could I get a scholarship?', reply: <>I’ll check the CSE scholarship rules using your earlier score of <strong>67%</strong>.</> },
  { topic: 'Fees', ask: 'How much would my first year cost?', reply: <>I’ll check whether your <strong>67%</strong> qualifies for a scholarship before estimating fees.</> },
  { topic: 'Callback', ask: 'Could a counsellor call me?', reply: <>I can ask a counsellor about <strong>B.Tech CSE</strong>. No request is sent in this demo.</> },
]

// Animate the actual two values from their place in the sentence to their
// place in session memory. Measure only on a step change, never per frame.
function ApplicantDetails({ step, topic }: { step: number; topic: string }) {
  const details = useRef<HTMLDivElement>(null)
  useIsoLayoutEffect(() => {
    const node = details.current
    if (!node || !step || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const transitions: Animation[] = []
    for (const key of ['course', 'marks']) {
      if (step > 1 && (topic === 'Callback') !== (key === 'course')) continue
      const origin = node.querySelector<HTMLElement>('b[data-field=' + key + ']')
      const token = node.querySelector<HTMLElement>('strong[data-field=' + key + ']')
      if (!origin || !token?.animate) continue
      const from = origin.getBoundingClientRect()
      const to = token.getBoundingClientRect()
      const x = from.x + from.width / 2 - to.x - to.width / 2
      const y = from.y + from.height / 2 - to.y - to.height / 2
      transitions.push(token.animate([
        { transform: 'translate(' + x + 'px,' + y + 'px) scale(.84)', opacity: 0 },
        { offset: .15, opacity: 1 },
        { offset: .8, transform: 'translateY(-2px) scale(1.07)' },
        { transform: 'none' },
      ], { duration: 520, delay: key === 'marks' ? 70 : 0, easing: 'cubic-bezier(.25,.67,.24,1)', fill: 'backwards' }))
    }
    return () => transitions.forEach(a => a.cancel())
  }, [step, topic])

  return (
    <div ref={details}>
      <p className="applicant-msg">
        I scored <b data-field="marks">670/1,000</b> in MPC. Can I apply for <b data-field="course">B.Tech CSE</b>?
      </p>
      <div className="memory-line">
        <BookmarkCheck size={16} aria-hidden="true" />
        <span>{step ? 'Remembered' : 'In this chat'}</span>
        <strong data-field="course">B.Tech CSE</strong>
        <strong data-field="marks">{step ? '67%' : '670/1,000'}</strong>
      </div>
    </div>
  )
}

export default function Admissions() {
  const [index, setIndex] = useState(0)
  const question = followUps[index]
  return (
    <Player name="SRU Buddy" card="admissions" actions={['Read marks', 'Follow up', 'See reply']}>
      {(step, choose) => (
        <>
          <DemoHeader label="Sample conversation">Admissions chat</DemoHeader>
          <div className="admission-thread">
            <ApplicantDetails step={step} topic={question.topic} />
            <div className="chat-turn" key={step + '-' + index}>
              <span className="buddy-face"><MessagesSquare size={17} aria-hidden="true" /></span>
              <div>
                {step === 0 && <p>I’ll check the CSE eligibility rules. What else would you like to know?</p>}
                {step === 1 && <p>Your marks work out to <strong>67%</strong>. I’ll keep that score for your next question.</p>}
                {step === 2 && <><p className="question-echo"><CornerDownRight size={15} aria-hidden="true" />{question.ask}</p>
                  <p>{index === 2 ? 'I already know the course you’re interested in.' : 'I found your marks in our earlier messages.'}</p></>}
                {step === 3 && <><p className="question-echo"><CornerDownRight size={15} aria-hidden="true" />{question.ask}</p><p>{question.reply}</p></>}
              </div>
            </div>
            <div className="sample-actions js-only" role="group" aria-label="Ask a follow-up">
              {followUps.map(({ topic }, i) => (
                <button type="button" key={topic} aria-pressed={step >= 2 && index === i}
                  onClick={() => { setIndex(i); choose(3) }}>
                  {step >= 2 && index === i && <Check size={14} aria-hidden="true" />}{topic}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </Player>
  )
}
