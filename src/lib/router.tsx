import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import { flushSync } from 'react-dom'

// A deliberately small router: history API, base-path aware.
// Pages are prerendered at build time, so every URL also works without JS.

export const BASE = import.meta.env.BASE_URL.replace(/\/+$/, '')

export function normalize(pathname: string) {
  let path = pathname
  if (BASE && path.startsWith(BASE)) path = path.slice(BASE.length)
  path = path.replace(/index\.html$/, '').replace(/\/+$/, '')
  return path || '/'
}

/** Build an href from an app path such as '/', '/work/x' or '/#contact'.
 *  Pages are emitted as /work/x/index.html, so links end in a slash. */
export function href(path: string) {
  if (path.startsWith('/#')) return BASE + '/' + path.slice(1)
  if (path === '/') return BASE + '/'
  return BASE + path.replace(/\/?$/, '/')
}

export type Route =
  | { name: 'home' }
  | { name: 'leadership' }
  | { name: 'work'; slug: string }
  | { name: 'notfound' }

export function matchRoute(path: string): Route {
  if (path === '/') return { name: 'home' }
  if (path === '/leadership') return { name: 'leadership' }
  const work = /^\/work\/([a-z0-9-]+)$/.exec(path)
  if (work) return { name: 'work', slug: work[1] }
  return { name: 'notfound' }
}

interface RouterValue {
  path: string
  origin?: string
  navigate: (to: string, trigger?: HTMLAnchorElement) => void
}

const RouterContext = createContext<RouterValue>({
  path: '/',
  navigate: () => {},
})

type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void) => unknown
}

/** Same-page jumps follow the CSS smooth scroll; after a page change, jump instantly. */
function scrollToHash(hash: string, behavior: ScrollBehavior = 'auto') {
  if (!hash) {
    window.scrollTo({ top: 0, behavior: 'instant' })
    return false
  }
  let id = hash.slice(1)
  try { id = decodeURIComponent(id) } catch { /* A literal percent sign can be part of a hash. */ }
  const target = document.getElementById(id) ?? (id === 'context' ? document.getElementById('problem') : null)
  if (!target) return false
  const disclosure = target.closest('details')
  if (disclosure) disclosure.open = true
  target.scrollIntoView({ block: 'start', behavior })
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
      target.matches('.record li, .record details, .case-sec, .evidence, .current')) {
    target.animate?.([{ backgroundColor: 'var(--signal-wash)' }, { backgroundColor: 'transparent' }], {duration: 1100})
  }
  if (target.tabIndex < 0 && !target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1')
  target.focus({ preventScroll: true })
  return true
}

function focusMain() {
  const heading = document.querySelector<HTMLElement>('main h1')
  if (!heading) return
  heading.setAttribute('tabindex', '-1')
  heading.focus({ preventScroll: true })
}

export function RouterProvider({
  initialPath,
  children,
}: {
  initialPath: string
  children: ReactNode
}) {
  const [path, setPath] = useState(initialPath)
  const [origin, setOrigin] = useState<string>()

  // Store only stable link IDs, disclosure states and coordinates. No form values.
  function remember(trigger?: HTMLAnchorElement) {
    const details = Array.from(document.querySelectorAll<HTMLDetailsElement>('main details[id]'))
    window.history.replaceState({
      ...window.history.state, scrollY: window.scrollY,
      returnTo: trigger?.id || document.activeElement?.id || '',
      disclosures: Object.fromEntries(details.map(d => [d.id, d.open])),
    }, '')
  }

  const navigate = useCallback((to: string, trigger?: HTMLAnchorElement) => {
    const url = new URL(to, window.location.href)
    const view = new URLSearchParams(window.location.search).get('view')
    if (view && !url.searchParams.has('view')) url.searchParams.set('view', view)
    const next = normalize(url.pathname)
    const current = normalize(window.location.pathname)
    const target = url.pathname + url.search + url.hash
    if (target !== window.location.pathname + window.location.search + window.location.hash) {
      remember(trigger)
      const origin = next === current ? window.history.state?.origin : trigger?.id
      // A case study may open at a specific section, such as #validation.
      // Only a direct arrival from another route can go back in one step.
      window.history.pushState({ origin, fromRoute: next !== current }, '', target)
    }
    if (next === current) {
      if (!scrollToHash(url.hash)) focusMain()
      return
    }
    const update = () => {
      flushSync(() => { setPath(next); setOrigin(window.history.state?.origin) })
      if (!scrollToHash(url.hash, 'instant')) focusMain()
    }
    const doc = document as ViewTransitionDocument
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (doc.startViewTransition && !reduce) doc.startViewTransition(update)
    else update()
  }, [])

  useEffect(() => {
    // Restore scroll ourselves: the browser would restore it before the new page renders.
    window.history.scrollRestoration = 'manual'
    const onUnload = () => {
      window.history.scrollRestoration = 'auto'
    }
    if (window.location.hash && window.location.hash !== '#resume') scrollToHash(window.location.hash, 'instant')
    const onPop = (event: PopStateEvent) => {
      const state = event.state
      if (state?.resumeViewer || document.querySelector('.resume-viewer[open]')) return
      flushSync(() => { setPath(normalize(window.location.pathname)); setOrigin(state?.origin) })
      for (const el of document.querySelectorAll<HTMLDetailsElement>('main details[id]')) {
        if (typeof state?.disclosures?.[el.id] === 'boolean') el.open = state.disclosures[el.id]
      }
      if (typeof state?.scrollY === 'number') {
        window.scrollTo({ top: state.scrollY, behavior: 'instant' })
        const trigger = state.returnTo && document.getElementById(state.returnTo)
        if (trigger) trigger.focus({ preventScroll: true })
      } else scrollToHash(window.location.hash, 'instant')
    }
    const onClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return
      const anchor = (event.target as Element | null)?.closest?.('a')
      if (!anchor || anchor.target || anchor.hasAttribute('download')) return
      const url = new URL(anchor.href, window.location.href)
      if (url.origin !== window.location.origin) return
      if (BASE && !url.pathname.startsWith(BASE)) return
      if (/\.(pdf|png|jpe?g|webp|svg|txt|xml)$/i.test(url.pathname)) return
      event.preventDefault()
      if (anchor.hasAttribute('data-return') && window.history.state?.fromRoute && window.history.state?.origin) window.history.back()
      else navigate(url.href, anchor)
    }
    window.addEventListener('popstate', onPop)
    window.addEventListener('pagehide', onUnload)
    document.addEventListener('click', onClick)
    return () => {
      window.removeEventListener('popstate', onPop)
      window.removeEventListener('pagehide', onUnload)
      document.removeEventListener('click', onClick)
    }
  }, [navigate])

  return (
    <RouterContext.Provider value={{ path, navigate, origin }}>
      {children}
    </RouterContext.Provider>
  )
}

export function useRouter() {
  return useContext(RouterContext)
}
