import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type AnchorHTMLAttributes,
  type CSSProperties,
  type KeyboardEvent,
} from 'react'
import { ArrowUpRight, Download, Github, Linkedin, Mail, Minus, Phone, Plus, X } from 'lucide-react'
import pages from '../content/resume-pages.json'
import { profile } from '../content/profile'
import { useIsoLayoutEffect } from '../lib/hooks'
import { openResume, warmResume } from '../lib/nav'

// The résumé, read in place. Phones cannot show a PDF inside a page reliably, so the
// viewer shows page images made from the PDF by scripts/resume.mjs, keeps the PDF's
// links clickable on top of them, and offers the PDF itself to download or open.
// Opening it adds a history entry, so the phone's Back button closes it instead of
// leaving the site.

const base = import.meta.env.BASE_URL
const ZOOMS = [1, 1.5, 2]
/** Width of a page at 100% on a wide screen, in CSS pixels (matches overlays.css). */
const PAGE_WIDTH = 820
const CLOSE_MS = 160

type HistoryState = { resumeViewer?: boolean } | null

/** A link to the PDF that opens the viewer instead. Without JavaScript, or with a
 *  modifier key (open in a new tab), it still goes to the PDF. */
export function ResumeLink({ onClick, children, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a
      {...rest}
      href={profile.resume}
      aria-haspopup="dialog"
      onPointerEnter={warmResume}
      onFocus={warmResume}
      onClick={(event) => {
        onClick?.(event)
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        )
          return
        event.preventDefault()
        openResume()
      }}
    >
      {children}
    </a>
  )
}

function linkName(label: string, href: string) {
  if (!/^https?:/.test(href)) return label
  const host = new URL(href).hostname.replace(/^www\./, '')
  return label.toLowerCase().includes(host.split('.')[0]) ? label : `${label} (${host})`
}

export default function ResumeViewer() {
  const dialog = useRef<HTMLDialogElement>(null)
  const body = useRef<HTMLDivElement>(null)
  const closeTimer = useRef(0)
  const anchor = useRef<{ x: number; y: number } | null>(null)
  const [warm, setWarm] = useState(false)
  const [closing, setClosing] = useState(false)
  const [zoom, setZoom] = useState(0)

  const show = useCallback((fromHistory = false) => {
    const element = dialog.current
    setWarm(true)
    if (!element || element.open) return
    if (!fromHistory) {
      const url = window.location.hash === '#resume' ? window.location.pathname + window.location.search : undefined
      // The router restores scrollY when this entry is popped; keep it where it is.
      window.history.replaceState({ ...window.history.state, scrollY: window.scrollY }, '', url)
      window.history.pushState({ ...window.history.state, resumeViewer: true }, '')
    }
    window.clearTimeout(closeTimer.current)
    setClosing(false)
    element.showModal()
    // Focus the pages, so the arrow keys and Page Down scroll the résumé straight away.
    body.current?.focus({ preventScroll: true })
  }, [])

  const requestClose = useCallback(() => {
    const element = dialog.current
    if (!element?.open) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      element.close()
      return
    }
    setClosing(true)
    window.clearTimeout(closeTimer.current)
    closeTimer.current = window.setTimeout(() => element.close(), CLOSE_MS)
  }, [])

  // Every way of closing ends here (button, Esc, backdrop, Back, the browser's own close).
  const onClose = () => {
    window.clearTimeout(closeTimer.current)
    setClosing(false)
    setZoom(0)
    if ((window.history.state as HistoryState)?.resumeViewer) window.history.back()
  }

  useEffect(() => {
    const open = () => show()
    const preload = () => setWarm(true)
    const onPop = (event: PopStateEvent) => {
      const wanted = (event.state as HistoryState)?.resumeViewer === true
      if (wanted && !dialog.current?.open) show(true)
      else if (!wanted && dialog.current?.open) requestClose()
    }
    window.addEventListener('resume:open', open)
    window.addEventListener('resume:warm', preload)
    window.addEventListener('popstate', onPop)
    // A shared link to /#resume opens the viewer.
    if (window.location.hash === '#resume') show()
    return () => {
      window.removeEventListener('resume:open', open)
      window.removeEventListener('resume:warm', preload)
      window.removeEventListener('popstate', onPop)
      window.clearTimeout(closeTimer.current)
    }
  }, [show, requestClose])

  // Keep the middle of the view in place when zooming.
  const zoomTo = (next: number) => {
    const target = Math.min(ZOOMS.length - 1, Math.max(0, next))
    const element = body.current
    if (target === zoom) return
    if (element) {
      anchor.current = {
        x: (element.scrollLeft + element.clientWidth / 2) / element.scrollWidth,
        y: (element.scrollTop + element.clientHeight / 2) / element.scrollHeight,
      }
    }
    setZoom(target)
  }

  useIsoLayoutEffect(() => {
    const element = body.current
    const point = anchor.current
    if (!element || !point) return
    element.scrollLeft = point.x * element.scrollWidth - element.clientWidth / 2
    element.scrollTop = point.y * element.scrollHeight - element.clientHeight / 2
    anchor.current = null
  }, [zoom])

  const onKeyDown = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return
    if (event.key === '+' || event.key === '=') zoomTo(zoom + 1)
    else if (event.key === '-' || event.key === '_') zoomTo(zoom - 1)
    else if (event.key === '0') zoomTo(0)
    else return
    event.preventDefault()
  }

  const scale = ZOOMS[zoom]
  const sizes = `(min-width: 900px) ${Math.round(PAGE_WIDTH * scale)}px, ${Math.round(100 * scale)}vw`

  return (
    <dialog
      ref={dialog}
      className={'resume-viewer' + (closing ? ' is-closing' : '')}
      aria-labelledby="resume-viewer-title"
      onCancel={(event) => {
        event.preventDefault()
        requestClose()
      }}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialog.current) requestClose()
      }}
      onKeyDown={onKeyDown}
    >
      <div className="resume-bar">
        <div className="resume-heading">
          <h2 id="resume-viewer-title" className="resume-title">
            Résumé
          </h2>
          <p className="resume-meta">
            {profile.name} · {pages.length === 1 ? '1 page' : `${pages.length} pages`}
          </p>
        </div>
        <div className="resume-zoom" role="group" aria-label="Zoom">
          <button
            type="button"
            className="icon-button"
            onClick={() => zoomTo(zoom - 1)}
            disabled={zoom === 0}
            aria-label="Zoom out"
            aria-keyshortcuts="-"
          >
            <Minus size={16} aria-hidden="true" />
          </button>
          <output aria-live="polite">{Math.round(scale * 100)}%</output>
          <button
            type="button"
            className="icon-button"
            onClick={() => zoomTo(zoom + 1)}
            disabled={zoom === ZOOMS.length - 1}
            aria-label="Zoom in"
            aria-keyshortcuts="+"
          >
            <Plus size={16} aria-hidden="true" />
          </button>
        </div>
        <button type="button" className="icon-button resume-close" onClick={requestClose} aria-label="Close résumé">
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      <div
        ref={body}
        className="resume-body"
        tabIndex={0}
        role="region"
        aria-label="Résumé pages"
      >
        <div className="resume-stack" style={{ '--zoom': scale } as CSSProperties}>
          {pages.map((page, index) => (
            <figure
              key={index}
              className="resume-page"
              style={{ aspectRatio: `${page.width} / ${page.height}` }}
            >
              {warm && (
                <img
                  src={base + page.srcset[0].file}
                  srcSet={page.srcset.map((s) => `${base}${s.file} ${s.width}w`).join(', ')}
                  sizes={sizes}
                  width={page.width}
                  height={page.height}
                  decoding="async"
                  alt={`Résumé of ${profile.name}, page ${index + 1} of ${pages.length}.`}
                />
              )}
              {warm &&
                page.links.map((link) => (
                  <a
                    key={link.href}
                    className="resume-link"
                    href={link.href}
                    title={linkName(link.label, link.href)}
                    {...(/^https?:/.test(link.href) ? { target: '_blank', rel: 'noopener' } : {})}
                    style={{ left: link.x + '%', top: link.y + '%', width: link.w + '%', height: link.h + '%' }}
                    // A convenience for mouse and touch, sized like the text it covers. Keyboard
                    // and screen-reader users get the same links from the PDF and the bar below.
                    tabIndex={-1}
                    aria-hidden="true"
                  />
                ))}
            </figure>
          ))}
        </div>
      </div>

      <div className="resume-foot">
        <a className="btn btn-ink" href={profile.resume} download={profile.resumeDownloadName}>
          <Download size={16} aria-hidden="true" /> Download PDF
        </a>
        <a className="btn btn-line" href={profile.resume} target="_blank" rel="noopener">
          Open PDF <ArrowUpRight size={16} aria-hidden="true" />
        </a>
        <ul className="resume-contact" aria-label="Contact">
          <li>
            <a className="icon-button" href={'mailto:' + profile.email} aria-label={'Email ' + profile.email} title="Email">
              <Mail size={18} aria-hidden="true" />
            </a>
          </li>
          <li>
            <a className="icon-button" href={profile.phoneHref} aria-label={'Call ' + profile.phone} title="Phone">
              <Phone size={18} aria-hidden="true" />
            </a>
          </li>
          <li>
            <a className="icon-button" href={profile.linkedin} target="_blank" rel="noopener" aria-label="LinkedIn" title="LinkedIn">
              <Linkedin size={18} aria-hidden="true" />
            </a>
          </li>
          <li>
            <a className="icon-button" href={profile.github} target="_blank" rel="noopener" aria-label="GitHub" title="GitHub">
              <Github size={18} aria-hidden="true" />
            </a>
          </li>
        </ul>
      </div>
    </dialog>
  )
}
