import Choices from '../Choices'
import { useEffect, useId, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { useReducedMotion } from '../../lib/hooks'

// An illustrative walk-through of SRU Buddy's workflow, built from the
// capabilities on Mahesh's résumé. It is not live data, and it says so.

type NodeId = 'router' | 'memory' | 'retrieve' | 'eligibility' | 'estimate' | 'answer' | 'callback'

const nodes: Record<NodeId, { label: string; tech: string }> = {
  router: { label: 'Understand the request', tech: 'LangGraph agent' },
  memory: { label: 'Recall applicant details', tech: 'Session state' },
  retrieve: { label: 'Find official policy', tech: 'Vector retrieval' },
  eligibility: { label: 'Check eligibility', tech: 'Eligibility step' },
  estimate: { label: 'Estimate fees', tech: 'Fee & scholarship step' },
  answer: { label: 'Answer from the documents', tech: 'Grounded response' },
  callback: { label: 'Request a counsellor', tech: 'Callback workflow' },
}

const stages: { name: string; nodes: NodeId[] }[] = [
  { name: 'Understand', nodes: ['router'] },
  { name: 'Remember', nodes: ['memory'] },
  { name: 'Ground', nodes: ['retrieve', 'eligibility', 'estimate'] },
  { name: 'Respond', nodes: ['answer', 'callback'] },
]

const scenarios: {
  id: string
  short: string
  question: string
  path: NodeId[]
  notes: Partial<Record<NodeId, string>>
}[] = [
  {
    id: 'fees',
    short: 'Fees',
    question: 'What will my first year cost?',
    path: ['router', 'memory', 'retrieve', 'estimate', 'answer'],
    notes: {
      router: 'Recognises a fee question.',
      memory: 'Uses the course, marks and concessions shared earlier.',
      retrieve: 'Fetches the official fee structure.',
      estimate: 'Applies scholarships and concessions.',
      answer: 'Replies with an estimate built from official figures.',
    },
  },
  {
    id: 'eligibility',
    short: 'Eligibility',
    question: 'Am I eligible for B.Tech CSE?',
    path: ['router', 'memory', 'retrieve', 'eligibility', 'answer'],
    notes: {
      router: 'Recognises an eligibility question.',
      memory: 'Uses the board and marks already shared.',
      retrieve: 'Pulls the programme’s official criteria.',
      eligibility: 'Checks the applicant against those criteria.',
      answer: 'Explains the result, grounded in the rules.',
    },
  },
  {
    id: 'callback',
    short: 'Counsellor',
    question: 'Can a counsellor call me?',
    path: ['router', 'memory', 'callback'],
    notes: {
      router: 'Recognises a request for a person.',
      memory: 'Carries over the details already given.',
      callback: 'Starts a counsellor callback request.',
    },
  },
]

const STEP_MS = 760

export default function Trace() {
  const [index, setIndex] = useState(0)
  const scenario = scenarios[index]
  const [step, setStep] = useState(scenario.path.length - 1)
  const [playing, setPlaying] = useState(false)
  const reduce = useReducedMotion()
  function play(next: number) {
    setIndex(next)
    setStep(reduce ? scenarios[next].path.length - 1 : 0)
    setPlaying(!reduce)
  }

  useEffect(() => {
    if (!playing) return
    if (step >= scenario.path.length - 1) {
      setPlaying(false)
      return
    }
    const timer = window.setTimeout(() => setStep((s) => s + 1), STEP_MS)
    return () => window.clearTimeout(timer)
  }, [playing, step, scenario.path.length])

  function state(id: NodeId) {
    const at = scenario.path.indexOf(id)
    if (at === -1) return 'off'
    if (at < step) return 'done'
    if (at === step) return 'active'
    return 'todo'
  }

  const titleId = useId()
  return (
    <figure className="trace" aria-labelledby={titleId}>
      <div className="trace-head">
        <span className="fig-num">Fig. 1</span>
        <span className="trace-title" id={titleId}>
          How SRU Buddy handles a question
        </span>
      </div>
      <Choices className="trace-tabs" label="Sample applicant question" selected={index}
        options={scenarios.map((s) => s.short)} onSelect={play} />
      <p className="trace-question">
        <span className="trace-who">Applicant</span>
        <span className="trace-bubble">“{scenario.question}”</span>
      </p>
      <div className="trace-flow" aria-hidden="true">
        {stages.map((stage) => (
          <div className="trace-stage" key={stage.name}>
            <span className="trace-stage-name">{stage.name}</span>
            <div className="trace-nodes">
              {stage.nodes.map((id) => (
                <div className="trace-node" data-state={state(id)} key={id}>
                  <span className="trace-node-label">{nodes[id].label}</span>
                  <span className="trace-node-tech">{nodes[id].tech}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <ol className="trace-log" aria-label="What happens, step by step">
        {scenario.path.map((id, i) => (
          <li key={id} data-state={i <= step ? 'done' : 'todo'} aria-current={i === step ? 'step' : undefined}>
            <span className="trace-log-label">{nodes[id].label}</span>
            <span className="visually-hidden">: </span>
            {scenario.notes[id]}
          </li>
        ))}
      </ol>
      <figcaption className="trace-foot">
        <span>Illustrative workflow using sample questions.</span>
        {!reduce && <button type="button" className="text-button" onClick={() => play(index)}>
          <RotateCcw size={13} aria-hidden="true" /> Replay
        </button>}
      </figcaption>
    </figure>
  )
}
