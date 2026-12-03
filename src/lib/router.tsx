import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import { flushSync } from 'react-dom'

// A deliberately small router: two route shapes, history API, base-path aware.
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
  | { name: 'work'; slug: string }
  | { name: 'notfound' }

export function matchRoute(path: string): Route {
  if (path === '/') return { name: 'home' }
  const work = /^\/work\/([a-z0-9-]+)$/.exec(path)
  if (work) return { name: 'work', slug: work[1] }
  return { name: 'notfound' }
}

interface RouterValue {
  path: string
  navigate: (to: string) => void
}

const RouterContext = createContext<RouterValue>({
  path: '/',
  navigate: () => {},
})

type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void) => unknown
}

function scrollToHash(hash: string) {
  if (!hash) {
    window.scrollTo({ top: 0 })
    return false
  }
  const target = document.getElementById(decodeURIComponent(hash.slice(1)))
  if (!target) return false
  target.scrollIntoView({ block: 'start' })
  if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1')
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

  const navigate = useCallback((to: string) => {
    const url = new URL(to, window.location.href)
    const view = new URLSearchParams(window.location.search).get('view')
    if (view && !url.searchParams.has('view')) url.searchParams.set('view', view)
    const next = normalize(url.pathname)
    const current = normalize(window.location.pathname)
    const target = url.pathname + url.search + url.hash
    if (target !== window.location.pathname + window.location.search + window.location.hash)
      window.history.pushState(null, '', target)
    if (next === current) {
      scrollToHash(url.hash)
      return
    }
    const update = () => {
      flushSync(() => setPath(next))
      if (!scrollToHash(url.hash)) focusMain()
    }
    const doc = document as ViewTransitionDocument
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (doc.startViewTransition && !reduce) doc.startViewTransition(update)
    else update()
  }, [])

  useEffect(() => {
    const onPop = () => setPath(normalize(window.location.pathname))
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
      navigate(url.href)
    }
    window.addEventListener('popstate', onPop)
    document.addEventListener('click', onClick)
    return () => {
      window.removeEventListener('popstate', onPop)
      document.removeEventListener('click', onClick)
    }
  }, [navigate])

  return (
    <RouterContext.Provider value={{ path, navigate }}>
      {children}
    </RouterContext.Provider>
  )
}

export function useRouter() {
  return useContext(RouterContext)
}
