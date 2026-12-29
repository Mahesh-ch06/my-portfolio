import { ArrowRight, ChevronLeft, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react'
import type { ReactNode } from 'react'
import { useIsoLayoutEffect } from '../../lib/hooks'
import { usePlayback } from '../../lib/playback'
import { playFeedback, toggleDemoSound, useDemoSound } from '../../lib/demoSound'
import { useRouter } from '../../lib/router'
import { mapImage } from '../../content/campus'
import campus from '../../assets/campus-768.webp'

export function DemoHeader({ label, children }: { label: string; children: ReactNode }) {
  const { path } = useRouter()
  return (
    <div className="demo-head">
      <div className="landmark" aria-hidden="true">
        <img {...(path === '/' ? mapImage : {src: campus})} width={768} height={576} loading="lazy" alt="" />
      </div>
      <div className="demo-heading">
        <span>{label}</span>
        <div>{children}</div>
      </div>
    </div>
  )
}

interface Props {
  name: string
  card: string
  actions: string[]
  children: (step: number, choose: (index: number) => void) => ReactNode
  onStep?: (index: number) => void
  onAdvance?: () => void
}

export default function Player({ name, card, actions, children, onAdvance, onStep }: Props) {
  const { ref, step, playing, visible, ended, select, toggle } = usePlayback<HTMLDivElement>(actions.length + 1, 4200)
  useIsoLayoutEffect(() => { onStep?.(step) }, [step, onStep])
  const sound = useDemoSound()
  const SoundIcon = sound === 'on' ? Volume2 : VolumeX
  const Icon = ended ? RotateCcw : playing ? Pause : Play
  const playLabel = ended ? 'Replay' : playing ? 'Pause' : 'Play'
  const soundLabel = sound === 'unavailable' ? 'Audio unavailable' : 'Sound ' + sound

  function choose(index: number) {
    select(index)
    playFeedback(index === actions.length)
  }

  function advance(index: number) {
    onAdvance?.()
    choose(index)
  }

  return (
    <div className={'demo player ' + card} role="group" ref={ref} aria-label={name + ' interactive example'}
      data-step={step} data-running={playing && visible}>
      <div className="demo-content" aria-live={playing ? 'off' : 'polite'} aria-atomic="true">
        {children(step, choose)}
      </div>
      <div className="demo-steps js-only" aria-hidden="true">
        {Array.from({ length: actions.length + 1 }, (_, i) => (
          <i key={i} className={i <= step ? 'passed' : undefined} />
        ))}
      </div>
      <div className="demo-bar js-only">
        <button type="button" className="demo-play" onClick={() => { onAdvance?.(); playFeedback(); toggle() }}
          aria-label={playLabel + ' ' + name + ' example'} title={playLabel}>
          <Icon aria-hidden="true" size={16} fill={ended ? 'none' : 'currentColor'} />
        </button>
        <button type="button" className="demo-sound" role="switch" aria-label={sound === 'unavailable' ? soundLabel : 'Sound effects'}
          aria-checked={sound === 'on'} onClick={toggleDemoSound} disabled={sound === 'unavailable'}
          title={soundLabel}>
          <SoundIcon aria-hidden="true" size={17} />
          <span>{soundLabel}</span>
        </button>
        <button type="button" className="demo-back" aria-label="Previous step" title="Previous step"
          onClick={() => advance(step - 1)} disabled={step === 0}>
          <ChevronLeft aria-hidden="true" size={19} />
        </button>
        <button type="button" className="demo-next" onClick={() => advance(ended ? 0 : step + 1)}>
          {ended ? <>Start over <RotateCcw size={15} aria-hidden="true" /></> :
            <>{actions[step]} <ArrowRight size={16} aria-hidden="true" /></>}
        </button>
      </div>
    </div>
  )
}
