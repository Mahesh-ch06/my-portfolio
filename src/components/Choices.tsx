import { useRef, type KeyboardEvent } from 'react'

interface ChoicesProps {
  className: string
  label: string
  options: string[]
  selected: number
  onSelect: (index: number) => void
}

// One Tab stop per group, arrow navigation with wraparound, and native Space/Enter.
export default function Choices({ className, label, options, selected, onSelect }: ChoicesProps) {
  const buttons = useRef<(HTMLButtonElement | null)[]>([])
  function onKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const delta: Record<string, number> = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }
    if (!(event.key in delta)) return
    event.preventDefault()
    const next = (index + delta[event.key] + options.length) % options.length
    onSelect(next)
    buttons.current[next]?.focus()
  }

  return (
    <div className={className} role="radiogroup" aria-label={label}>
      {options.map((option, index) => (
        <button key={option} type="button" role="radio" aria-checked={index === selected}
          ref={(el) => { buttons.current[index] = el }}
          tabIndex={index === selected ? 0 : -1}
          onKeyDown={(event) => onKey(event, index)} onClick={() => onSelect(index)}>
          {option}
        </button>
      ))}
    </div>
  )
}
