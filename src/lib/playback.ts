import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from './hooks'

export const SCENE_MS = 3300

export function useInView<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let inView = !('IntersectionObserver' in window)
    const sync = () => setVisible(inView && !document.hidden)
    const observer = inView ? null : new IntersectionObserver(([entry]) => {
      inView = entry.intersectionRatio >= 0.45
      sync()
    }, { threshold: 0.45 })
    observer?.observe(el)
    document.addEventListener('visibilitychange', sync)
    sync()
    return () => {
      observer?.disconnect()
      document.removeEventListener('visibilitychange', sync)
    }
  }, [])

  return { ref, visible }
}

// A short, one-pass preview. Manual input always wins over the timer.
export function usePlayback<T extends HTMLElement>(length: number, delay = SCENE_MS, autoplay = true) {
  const { ref, visible } = useInView<T>()
  const [intent, setIntent] = useState<'auto' | 'pause' | 'play'>(autoplay ? 'auto' : 'pause')
  const [step, setStep] = useState(0)
  const remaining = useRef(delay)
  const reduced = useReducedMotion()
  const ended = step === length - 1
  const playing = !ended && (intent === 'play' || (intent === 'auto' && !reduced))

  useEffect(() => {
    remaining.current = delay
  }, [delay, step])

  useEffect(() => {
    if (!visible || !playing) return
    const start = performance.now()
    const id = window.setTimeout(() => setStep(step + 1), remaining.current)
    return () => {
      window.clearTimeout(id)
      remaining.current = Math.max(0, remaining.current - (performance.now() - start))
    }
  }, [playing, step, visible])

  function select(index: number) {
    setIntent('pause')
    setStep(index)
  }

  function toggle() {
    if (ended) setStep(0)
    setIntent(playing ? 'pause' : 'play')
  }

  return { ref, step, playing, visible, manual: intent !== 'auto', ended, select, toggle }
}
