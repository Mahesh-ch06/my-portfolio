import { useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { projects } from '../data/profile'

const results = [
  { label: 'Baseline', rate: 79.4 },
  { label: 'Final', rate: 88.5 },
]

export default function BuddyFeature() {
  const [selection, setSelection] = useState(1)
  const result = results[selection]
  // A radial scale from 0 to 100%. The inner trace marks the baseline for comparison.
  const sweep = 268
  const turn = (value: number) => 136 + (value * sweep) / 100
  return (
    <figure className="instrument" aria-labelledby="instrument-title">
      <figcaption>
        <div>
          <p className="plate-label">Response evaluation</p>
          <h2 id="instrument-title">SRU Buddy</h2>
        </div>
        <a
          href={projects[0].demo}
          className="plate-demo"
          aria-label="Live demo of SRU Buddy"
        >
          Live demo <ArrowUpRight size={14} />
        </a>
      </figcaption>
      <div className="gauge">
        <svg viewBox="0 0 380 244" aria-hidden="true">
          <g transform="translate(190 146)">
            {[0, 1, 2, 3, 4].map((i) => (
              <circle
                key={i}
                r={62 + i * 16}
                fill="none"
                stroke="#718477"
                opacity=".23"
                strokeDasharray="2 4"
              />
            ))}
            {Array.from({ length: 121 }, (_, i) => {
              const progress = (i / 120) * 100
              return (
                <g key={i} transform={'rotate(' + turn(progress) + ')'}>
                  <line
                    x1={i % 6 === 0 ? 104 : 112}
                    x2="130"
                    y1="0"
                    y2="0"
                    stroke={progress <= result.rate ? '#c9ed81' : '#486353'}
                    strokeWidth={i % 6 === 0 ? 2.3 : 1.7}
                  />
                </g>
              )
            })}
            <circle
              r="100"
              fill="none"
              stroke="#adc4ab"
              strokeWidth="1.3"
              pathLength="100"
              strokeDasharray={(79.4 * sweep) / 360 + ' 100'}
              transform="rotate(136)"
            />
            <g transform={'rotate(' + turn(result.rate) + ')'}>
              <path d="M97 -4L104 0L97 4Z" fill="#defca3" />
            </g>
          </g>
        </svg>
        <div className="gauge-value" aria-live="polite">
          <strong>
            {result.rate}
            <small>%</small>
          </strong>
          <span>Response pass rate</span>
        </div>
        <div className="gauge-control" aria-label="Evaluation comparison">
          {results.map((option, i) => (
            <button
              key={option.label}
              type="button"
              aria-pressed={selection === i}
              onClick={() => setSelection(i)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
      <div className="instrument-foot">
        <strong>
          +9.1 <small>pp</small>
        </strong>
        <p>
          Improvement in code-generated responses across four rounds of 1,000
          simulated students each.
        </p>
      </div>
    </figure>
  )
}
