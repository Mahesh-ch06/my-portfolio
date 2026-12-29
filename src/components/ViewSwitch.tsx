import { useRef, type KeyboardEvent } from 'react'
import { useView, type View } from '../lib/view'

const options: { value: View; label: string }[] = [
  { value: 'recruiter', label: 'Recruiter' },
  { value: 'engineer', label: 'Engineer' },
]

export default function ViewSwitch({ id = 'view' }: { id?: string }) {
  const { view, setView } = useView()
  const refs = useRef<(HTMLButtonElement | null)[]>([])

  function onKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return
    event.preventDefault()
    const next = (index + 1) % options.length
    setView(options[next].value)
    refs.current[next]?.focus()
  }

  return (
    <div className="view-options js-only">
      <div className="view-switch" role="radiogroup" aria-labelledby={id + '-label'}>
        <span id={id + '-label'} className="view-switch-label">
          View as
        </span>
        {options.map((option, index) => (
          <button
            key={option.value}
            ref={(el) => {
              refs.current[index] = el
            }}
            type="button"
            role="radio"
            data-value={option.value}
            aria-checked={view === option.value}
            tabIndex={view === option.value ? 0 : -1}
            onClick={() => setView(option.value)}
            onKeyDown={(event) => onKey(event, index)}
          >
            {option.label}
          </button>
        ))}
      </div>
      {id === 'work-view' && <p className="view-help" aria-live="polite">
        {view === 'engineer' ? 'Architecture and trade-offs are visible.' : 'Engineer adds architecture and trade-offs.'}
      </p>}
    </div>
  )
}
