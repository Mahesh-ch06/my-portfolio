import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useIsoLayoutEffect } from './hooks'

// "View as Recruiter / Engineer": one switch changes reading depth site-wide.
// The choice lives on <html data-view> (set before paint by the inline script in
// index.html) so CSS can show or hide engineer-only detail without hydration
// mismatches, and in ?view=engineer so the engineering view can be shared.

export type View = 'recruiter' | 'engineer'

interface ViewValue {
  view: View
  setView: (view: View) => void
}

const ViewContext = createContext<ViewValue>({
  view: 'recruiter',
  setView: () => {},
})

export function ViewProvider({ children }: { children: ReactNode }) {
  const [view, setState] = useState<View>('recruiter')

  useIsoLayoutEffect(() => {
    const sync = () => {
      const query = new URLSearchParams(window.location.search)
      const next = query.get('view') === 'engineer' ? 'engineer' : 'recruiter'
      document.documentElement.dataset.view = next
      setState(next)
      try { localStorage.setItem('view', next) } catch { /* Storage is optional. */ }
    }
    if (document.documentElement.dataset.view === 'engineer') {
      setState('engineer')
      const url = new URL(window.location.href)
      url.searchParams.set('view', 'engineer')
      window.history.replaceState(window.history.state, '', url)
    }
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [])

  const setView = useCallback((next: View) => {
    document.documentElement.dataset.view = next
    try {
      localStorage.setItem('view', next)
    } catch {
      /* Storage is optional. */
    }
    const url = new URL(window.location.href)
    if (next === 'engineer') url.searchParams.set('view', 'engineer')
    else url.searchParams.delete('view')
    window.history.replaceState(window.history.state, '', url)
    setState(next)
  }, [])

  const value = useMemo(() => ({ view, setView }), [view, setView])
  return <ViewContext.Provider value={value}>{children}</ViewContext.Provider>
}

export function useView() {
  return useContext(ViewContext)
}
