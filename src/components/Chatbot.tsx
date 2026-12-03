import { useEffect, useRef, useState } from 'react'
import { ArrowUp, MessageCircle, X } from 'lucide-react'
import {
  credentials,
  education,
  roles,
  moreWork,
  profile,
  projects,
  recognition,
  skills,
} from '../data/profile'

const topics = ['Projects', 'Skills', 'Experience', 'Education', 'Contact']
function answer(question: string) {
  const q = question.toLowerCase()
  const project = [
    ...projects.map((p) => ({
      name: p.name,
      detail: p.description + ' ' + p.contribution,
    })),
    ...moreWork,
  ].find((p) => q.includes(p.name.toLowerCase()))
  if (project) return project.detail
  if (/experience|intern|kakatiya|leader|president|work history/.test(q))
    return roles
      .map(
        (role) =>
          role.title +
          ' at ' +
          role.organization +
          ' (' +
          role.date +
          '). ' +
          role.detail,
      )
      .join('\n\n')
  if (/educat|study|university|degree|gpa|graduat/.test(q))
    return (
      education.degree +
      ' at ' +
      education.university +
      '. Expected graduation: ' +
      education.graduation +
      '. CGPA: ' +
      education.cgpa +
      '.'
    )
  if (/certif|credential/.test(q))
    return credentials.map((row) => row.join(' — ')).join('\n')
  if (/hackathon|award|achievement|leetcode/.test(q))
    return recognition.map((row) => row.join(' — ')).join('\n\n')
  if (/skill|tech|language/.test(q))
    return skills.map((row) => row.join(' — ')).join('\n\n')
  if (/project|build|work/.test(q))
    return projects.map((p) => p.name + ' — ' + p.description).join('\n\n')
  if (/contact|mail|reach/.test(q))
    return (
      'Email Mahesh at ' +
      profile.email +
      ' or use the contact form on this page.'
    )
  return 'I can answer questions about the projects, skills, experience, education, awards, or contact details on this site.'
}
export default function Chatbot() {
  const dialog = useRef<HTMLDialogElement>(null)
  const log = useRef<HTMLDivElement>(null)
  const [input, setInput] = useState('')
  const [history, setHistory] = useState<{ q: string; a: string }[]>([])
  function ask(q: string) {
    if (!q.trim()) return
    setHistory((h) => [...h, { q: q.trim(), a: answer(q) }])
    setInput('')
  }
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight
  }, [history])
  return (
    <>
      <button className="text-link" onClick={() => dialog.current?.showModal()}>
        <MessageCircle size={16} /> Ask about Mahesh
      </button>
      <dialog className="guide" ref={dialog} aria-labelledby="guide-title">
        <div className="guide-head">
          <h3 id="guide-title">Portfolio assistant</h3>
          <button
            className="icon"
            aria-label="Close assistant"
            onClick={() => dialog.current?.close()}
          >
            <X size={18} />
          </button>
        </div>
        <div
          className="chat-log"
          ref={log}
          role="log"
          tabIndex={0}
          aria-label="Conversation history"
        >
          <p>What would you like to know about Mahesh?</p>
          {history.map((entry, i) => (
            <div key={i}>
              <b>{entry.q}</b>
              <p>{entry.a}</p>
            </div>
          ))}
        </div>
        <div className="topics">
          {topics.map((t) => (
            <button key={t} onClick={() => ask(t)}>
              {t}
            </button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            ask(input)
          }}
        >
          <input
            aria-label="Ask a question"
            placeholder="Ask a question…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <button className="icon" aria-label="Send question">
            <ArrowUp size={18} />
          </button>
        </form>
      </dialog>
    </>
  )
}
