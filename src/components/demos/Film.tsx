import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { ArrowRight, Film as FilmIcon, Pause, Play, RotateCcw } from 'lucide-react'
import films from '../../content/films.json'
import { useFilmTurn } from '../../lib/filmQueue'
import { useReducedMotion } from '../../lib/hooks'
import { useInView } from '../../lib/playback'

type Props = { kind: keyof typeof films; children: ReactNode }

export default function Film({ kind, children }: Props) {
  const { name, action, cover, cues, file, description } = films[kind]
  const path = import.meta.env.BASE_URL + 'media/' + file
  const video = useRef<HTMLVideoElement>(null)
  const meter = useRef<HTMLSpanElement>(null)
  const moveFocus = useRef(false)
  const { ref, visible } = useInView<HTMLElement>()
  const reduced = useReducedMotion()
  const [mode, setMode] = useState<'auto' | 'paused' | 'play' | 'ended'>('auto')
  const [interactive, setInteractive] = useState(false)
  const [failed, setFailed] = useState(false)
  const [cue, setCue] = useState(-1)
  const [enhanced, setEnhanced] = useState(false)
  const eligible = visible && !interactive && !failed && (mode === 'play' || (mode === 'auto' && !reduced))
  const { active, takeTurn } = useFilmTurn(file, eligible)

  useEffect(() => setEnhanced(true), [])

  // The activity precedes the switch in tab order. Enter it on a keyboard switch.
  useEffect(() => {
    if (!moveFocus.current) return
    const target = interactive ? '.player-bar button' : '.film-toggle'
    ref.current?.querySelector<HTMLButtonElement>(target)?.focus()
    moveFocus.current = false
  }, [interactive, ref])

  useEffect(() => {
    const clip = video.current
    if (!clip || !active) return
    let cancelled = false
    clip.muted = true
    clip.play().catch(() => {
      if (!cancelled) setMode('paused')
    })
    return () => {
      cancelled = true
      clip.pause()
    }
  }, [active])

  function update() {
    const clip = video.current
    if (!clip || !clip.duration) return
    const next = cues.reduce((index, [time], i) => Number(time) <= clip.currentTime ? i : index, 0)
    setCue(next)
    if (meter.current) meter.current.style.transform = 'scaleX(' + clip.currentTime / clip.duration + ')'
  }

  function toggle() {
    if (active) return setMode('paused')
    if (mode === 'ended' && video.current) video.current.currentTime = 0
    setMode('play')
    takeTurn()
  }

  function switchView(event: MouseEvent<HTMLButtonElement>) {
    moveFocus.current = event.detail === 0
    if (interactive) {
      if (video.current) video.current.currentTime = 0
      setMode('play')
      takeTurn()
    }
    setInteractive(!interactive)
  }

  const Icon = active ? Pause : mode === 'ended' ? RotateCcw : Play
  const verb = active ? 'Pause' : mode === 'ended' ? 'Replay' : 'Play'

  return (
    <figure ref={ref} className="film" aria-label={name + ' example'} data-kind={kind}>
      <div className="film-screen" hidden={interactive || failed}>
        <video ref={video} poster={path + '.webp'} src={path + '.mp4'} width={864} height={540}
          muted playsInline preload="none" controls={!enhanced} aria-label={description} onTimeUpdate={update}
          onEnded={() => setMode('ended')} onError={() => setFailed(true)} />
        <button type="button" className="film-toggle js-only" onClick={toggle} aria-label={verb + ' ' + name + ' film'}>
          <span><Icon size={16} fill={mode === 'ended' ? 'none' : 'currentColor'} aria-hidden="true" /></span>
        </button>
        <div className="film-meter js-only" aria-hidden="true"><span ref={meter} /></div>
      </div>
      {(interactive || failed) && children}
      {!failed && <figcaption>
        <span key={interactive ? 'sample' : cue}>{interactive ? 'Interactive example' : cue === -1 ? cover : cues[cue][1]}</span>
        <button type="button" className="js-only" onClick={switchView}>
          {interactive ? <><FilmIcon size={15} aria-hidden="true" /> Watch film</> : <>{action} <ArrowRight size={16} aria-hidden="true" /></>}
        </button>
      </figcaption>}
    </figure>
  )
}
