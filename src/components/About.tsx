import { useRef, useState, type KeyboardEvent } from 'react'
import { ArrowRight } from 'lucide-react'
import { useIsoLayoutEffect } from '../lib/hooks'
import { href } from '../lib/router'
import { club, education, profile } from '../content/profile'
import scenes from '../assets/about-scenes.webp'

// Each scene occupies one quadrant of the same transparent illustration.
const questions = [
  {
    id: 'intro', question: 'Who are you?',
    title: 'Hi, I’m ', accent: profile.firstName,
    answer: [
      'I’m from Nizamabad, Telangana. I study computer science at SR University in Warangal, specialising in AI and machine learning.',
      'I like building tools for campus life. SRU Buddy helps applicants explore their options, and CampusOS helps me find my next class.',
    ],
    link: 'Try CampusOS', to: '#project-campusos',
    sketch: 'M5 19C3 16 2 12 4 11c1-.5 2 1 4 3L6 6c-.4-2.5 2-3 3-.6l2 6-1-8c-.2-2.2 2.6-2 3-.2l1.2 7.4.5-6.7c.2-2 2.8-1.6 2.7.6L17 12l2-4.5c1-2 3-.8 2.5 1.2L20 16c-.9 5-4 7-9 6-2-.3-4-1.3-6-3Zm3-5c3-1 5 .5 5.5 3M2 5l1 2M6 1l.6 1',
  },
  {
    id: 'buddy', question: 'What did you build?',
    title: 'Meet ', accent: 'SRU Buddy',
    answer: [
      'I built the AI workflows behind SR University’s admissions assistant. Say you ask, “How much will I pay after my scholarship?”',
      'I designed SRU Buddy to look up the university’s fee rules and apply them to the course and marks you’ve already shared.',
    ],
    link: 'Try the admissions chat', to: '#project-sru-buddy',
    sketch: 'M6 7Q4 7 4 10v7q0 3 3 3h3l-1 3 5-3h4q3 0 3-3l-.3-7q0-3-3-3ZM12 7V4m0 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 1 0 0 3ZM8.5 11.5V13m7-1.5V13M10 16q2 2 4 0M1.5 12v3M23 12v3',
  },
  {
    id: 'team', question: 'How do you lead?',
    title: 'I bring ', accent: 'teams together',
    answer: [
      `As president of SR University’s AI & ML Club, I led the technical, design and outreach teams for a community of ${club.students} students.`,
      'For each workshop, I helped plan what we’d teach, how we’d present it and how we’d reach students.',
    ],
    link: 'How we ran events', to: href('/leadership'),
    sketch: 'M8.5 11a3.55 3.55 0 1 0 7.1 0 3.55 3.55 0 1 0-7.1 0ZM5.5 22c0-8 12.7-8.4 13 0M5 8c-4 .4-4 6.5.8 6M1 20q0-3.4 4-3.5M19 8c3.7.5 4 6-.5 6M23 20q0-3.3-3.7-3.5M12 1v3M6 3l1.5 2M18 3l-1.6 2',
  },
  {
    id: 'next', question: 'What’s next?',
    title: 'My next ', accent: 'role',
    answer: [
      `I graduate in ${education.graduation} and I’m looking for ${profile.seeking}.`,
      'I’d like to work on both sides of an AI product, from finding the right information to making the answer clear on screen.',
    ],
    link: 'Get in touch', to: '#contact',
    sketch: 'M1.7 10 22.5 2 17 22l-6-6.5-4 3.8.6-6.2L1.7 10Zm6 3.1L22.5 2 11 15.5M2 17l1.8-1.6M1 22l2.8-2.6',
  },
]

export default function About() {
  const [selected, select] = useState(0)
  const tabs = useRef<(HTMLButtonElement | null)[]>([])

  // Restore the answer when coming back from a case study. Changing
  // questions never adds another stop to the Back button.
  useIsoLayoutEffect(() => {
    const restore = () => {
      const index = questions.findIndex(q => q.id === window.history.state?.aboutQuestion)
      if (index >= 0) select(index)
    }
    restore()
    window.addEventListener('popstate', restore)
    return () => window.removeEventListener('popstate', restore)
  }, [])

  function choose(index: number) {
    select(index)
    window.history.replaceState({ ...window.history.state, aboutQuestion: questions[index].id }, '')
  }

  function onKey(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    const count = questions.length
    const columns = tabs.current.filter(tab => tab?.offsetTop === tabs.current[0]?.offsetTop).length
    const step = columns === 2 ? 2 : 1
    let next
    switch (e.key) {
      case 'Home': next = 0; break
      case 'End': next = count - 1; break
      case 'ArrowUp': next = (index + count - step) % count; break
      case 'ArrowDown': next = (index + step) % count; break
      case 'ArrowLeft': next = (index + count - 1) % count; break
      case 'ArrowRight': next = (index + 1) % count; break
      default: return
    }
    e.preventDefault()
    choose(next)
    tabs.current[next]?.focus({ preventScroll: true })
  }

  return (
    <div className="interview">
      <div className="question-side">
        <header className="about-label">
          <h2 id="about-title">About me<span>.</span></h2>
          <span className="pick-note js-only" aria-hidden="true">Pick one
            <svg viewBox="0 0 74 34" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d="M70 2C62 20 33 22 36 12S59 24 4 26M12 17L3 26L15 32" />
            </svg>
          </span>
        </header>
        <div className="questions js-only" role="tablist" aria-label="Questions for Mahesh" aria-orientation="vertical">
          {questions.map(({ id, question, sketch }, i) => (
            <button key={id} type="button" id={'ask-' + id} role="tab"
              ref={el => { tabs.current[i] = el }}
              aria-selected={i === selected} aria-controls={'reply-' + id}
              tabIndex={i === selected ? 0 : -1}
              onClick={() => choose(i)} onKeyDown={e => onKey(e, i)}>
              <svg className="question-ink" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65"
                strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={sketch} /></svg>
              {question}
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          ))}
        </div>
      </div>
      <div className="replies">
        {questions.map(({ id, title, accent, answer, link, to }, i) => (
          <div key={id} id={'reply-' + id} className="reply" data-active={selected === i}
            role="tabpanel" tabIndex={0} aria-labelledby={'ask-' + id}>
            <div className="ink-scene" aria-hidden="true">
              <div className="ink-window">
                <img src={scenes} width="1254" height="1254" alt="" loading="lazy" decoding="async" />
              </div>
            </div>
            <div className="reply-text">
              <h3>{title}<span>{accent}.
                <svg viewBox="0 0 160 14" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M3 10Q68 -1 156 6Q107 5 29 12" pathLength="1" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span></h3>
              {answer.map(line => <p key={line}>{line}</p>)}
              <a className="reading-link" href={to} id={'reply-link-' + id}>{link}<ArrowRight size={17} aria-hidden="true" /></a>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
