import { ArrowRight, Pause, Play, RotateCcw } from 'lucide-react'
import type { ReactNode } from 'react'
import { SCENE_MS, usePlayback } from '../../lib/playback'

interface Props {
  name: string
  label: string
  card: string
  scenes: string[]
  children: (step: number, select: (step: number) => void) => ReactNode
}

export default function Player({ name, label, card, scenes, children }: Props) {
  const { ref, step, playing, visible, ended, select, toggle } = usePlayback<HTMLDivElement>(scenes.length, SCENE_MS, false)
  const control = ended ? 'Replay' : playing ? 'Pause' : 'Play'
  const Icon = ended ? RotateCcw : playing ? Pause : Play

  return (
    <div className="demo player" role="group" ref={ref} aria-label={name + ' animated example'}
      data-step={step} data-running={playing && visible}>
      <div className="player-bar">
        <span className="sample-label">{label}</span>
        <button type="button" className="js-only" onClick={toggle} aria-label={control + ' ' + name + ' animation'}>
          <Icon size={14} aria-hidden="true" fill={ended ? 'none' : 'currentColor'} /> {control}
        </button>
      </div>
      <div className={'example ' + card}>
        <div className="scene" aria-live={playing ? 'off' : 'polite'} aria-atomic="true">
          {children(step, select)}
        </div>
        <div className="scene-actions js-only">
          <div className="scene-track" aria-hidden="true">
            {scenes.map((scene, i) => (
              <span key={scene} className={i <= step ? 'filled' : undefined}>
                {i === step && !ended && <i style={{ animationDuration: SCENE_MS + 'ms' }} />}
              </span>
            ))}
          </div>
          <button type="button" onClick={() => select(ended ? 0 : step + 1)}>
            {scenes[step]} {ended ? <RotateCcw size={14} aria-hidden="true" /> : <ArrowRight size={15} aria-hidden="true" />}
          </button>
        </div>
      </div>
    </div>
  )
}
