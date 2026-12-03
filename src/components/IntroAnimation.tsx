import { useEffect, useRef, useState } from 'react'
import { useIsoLayoutEffect } from '../lib/hooks'
import { useRouter } from '../lib/router'
import './IntroAnimation.css'

// The "hello" intro: same artwork and drawing timing as before. It plays once
// per session on the home page and is skipped for deep links, reduced motion, or
// the Skip button. The inline script in index.html decides whether it plays.
// The overlay is prerendered into the home page so it paints with the HTML
// instead of after the JavaScript loads; CSS shows it only while it should play.
// When it ends, the black sheet lifts away to reveal the page (styles/intro.css).

function release(fromIntro = false) {
  const root = document.documentElement
  // from-intro lets the page time its entrance to the curtain (styles/intro.css).
  if (fromIntro && root.classList.contains('intro-pending')) root.classList.add('from-intro')
  root.classList.remove('intro-pending')
  root.classList.add('ready')
}

type Phase = 'prerendered' | 'playing' | 'exiting' | 'done'
/** Length of the curtain lift that hands the screen to the page. */
const EXIT_MS = 1000

export default function IntroAnimation() {
  const { path } = useRouter()
  const dialog = useRef<HTMLDialogElement>(null)
  const [phase, setPhase] = useState<Phase>(path === '/' ? 'prerendered' : 'done')

  useIsoLayoutEffect(() => {
    setPhase((current) =>
      current !== 'prerendered'
        ? current
        : document.documentElement.classList.contains('intro-pending')
          ? 'playing'
          : 'done',
    )
  }, [])

  useIsoLayoutEffect(() => {
    if (phase !== 'playing') return
    const element = dialog.current
    if (element) {
      // Prerendered as a plain open dialog; make it modal without repainting.
      if (element.open) element.close()
      element.showModal()
      // Focus the dialog, not the Skip button, so no focus ring sits on the artwork.
      element.focus({ preventScroll: true })
    }
    try {
      sessionStorage.setItem('hello-seen', '1')
    } catch {
      /* Storage is optional. */
    }
    // The drawing started at first paint, so count the time already spent.
    const paint = performance.getEntriesByName('first-contentful-paint')[0]
    const elapsed = paint ? Math.max(0, performance.now() - paint.startTime) : 0
    const exit = window.setTimeout(() => setPhase('exiting'), Math.max(0, 1670 - elapsed))
    return () => window.clearTimeout(exit)
  }, [phase])

  useIsoLayoutEffect(() => {
    if (phase !== 'exiting') return
    // Stay modal while the curtain lifts: closing the dialog now would restore focus,
    // force a style pass while it is hidden and restart the drawing underneath.
    release(true)
    const done = window.setTimeout(() => setPhase('done'), EXIT_MS)
    return () => window.clearTimeout(done)
  }, [phase])

  useEffect(() => {
    if (phase !== 'done') return
    release()
    // Clear the entrance offset once the hero has settled, so later visits animate normally.
    const settle = window.setTimeout(
      () => document.documentElement.classList.remove('from-intro'),
      1200,
    )
    return () => window.clearTimeout(settle)
  }, [phase])

  const skip = () => setPhase((current) => (current === 'playing' ? 'exiting' : current))

  if (phase === 'done') return null
  return (
    <dialog
      ref={dialog}
      open
      tabIndex={-1}
      aria-label="Hello, I'm Mahesh"
      onCancel={(event) => {
        event.preventDefault()
        skip()
      }}
      className={
        'intro-overlay' +
        (phase === 'prerendered' ? ' intro-prerendered' : '') +
        (phase === 'exiting' ? ' intro-exit' : '')
      }
    >
      <div className="intro-content">
        <svg className="hello-svg" viewBox="0 0 1230.94 414.57" aria-hidden="true">
          <path
            className="hello-path"
            d="M-293.58-104.62S-103.61-205.49-60-366.25c9.13-32.45,9-58.31,0-74-10.72-18.82-49.69-33.21-75.55,31.94-27.82,70.11-52.22,377.24-44.11,322.48s34-176.24,99.89-183.19c37.66-4,49.55,23.58,52.83,47.92a117.06,117.06,0,0,1-3,45.32c-7.17,27.28-20.47,97.67,33.51,96.86,66.93-1,131.91-53.89,159.55-84.49,31.1-36.17,31.1-70.64,19.27-90.25-16.74-29.92-69.47-33-92.79,16.73C62.78-179.86,98.7-93.8,159-81.63S302.7-99.55,393.3-269.92c29.86-58.16,52.85-114.71,46.14-150.08-7.44-39.21-59.74-54.5-92.87-8.7-47,65-61.78,266.62-34.74,308.53S416.62-58,481.52-130.31s133.2-188.56,146.54-256.23c14-71.15-56.94-94.64-88.4-47.32C500.53-375,467.58-229.49,503.3-127a73.73,73.73,0,0,0,23.43,33.67c25.49,20.23,55.1,16,77.46,6.32a111.25,111.25,0,0,0,30.44-19.87c37.73-34.23,29-36.71,64.58-127.53C724-284.3,785-298.63,821-259.13a71,71,0,0,1,13.69,22.56c17.68,46,6.81,80-6.81,107.89-12,24.62-34.56,42.72-61.45,47.91-23.06,4.45-48.37-.35-66.48-24.27a78.88,78.88,0,0,1-12.66-25.8c-14.75-51,4.14-88.76,11-101.41,6.18-11.39,37.26-69.61,103.42-42.24,55.71,23.05,100.66-23.31,100.66-23.31"
            transform="translate(311.08 476.02)"
          />
        </svg>
        <svg className="mahesh-svg" viewBox="0 0 600 100" aria-hidden="true">
          <text x="50%" y="60%" textAnchor="middle" className="mahesh-text">
            I'm Mahesh..
          </text>
        </svg>
      </div>
      <button type="button" className="intro-skip" onClick={skip}>
        Skip intro
      </button>
    </dialog>
  )
}
