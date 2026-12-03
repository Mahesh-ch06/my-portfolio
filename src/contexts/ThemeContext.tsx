import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useIsoLayoutEffect } from '../lib/hooks'

// The inline script in index.html applies the saved or system theme before
// first paint. This provider mirrors that state after hydration.

interface ThemeContextType {
  isDark: boolean
  toggleTheme: () => void
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined)
const systemQuery = '(prefers-color-scheme: dark)'

function storedPreference() {
  try {
    return localStorage.getItem('theme')
  } catch {
    return null
  }
}

function apply(dark: boolean) {
  document.documentElement.classList.toggle('dark', dark)
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [isDark, setIsDark] = useState(false)

  useIsoLayoutEffect(() => {
    setIsDark(document.documentElement.classList.contains('dark'))
  }, [])

  useEffect(() => {
    const query = window.matchMedia(systemQuery)
    const sync = () => {
      if (storedPreference()) return
      apply(query.matches)
      setIsDark(query.matches)
    }
    query.addEventListener('change', sync)
    return () => query.removeEventListener('change', sync)
  }, [])

  const toggleTheme = useCallback(() => {
    setIsDark((current) => {
      const next = !current
      apply(next)
      try {
        localStorage.setItem('theme', next ? 'dark' : 'light')
      } catch {
        /* Keep the choice for this visit when storage is unavailable. */
      }
      return next
    })
  }, [])

  const value = useMemo(() => ({ isDark, toggleTheme }), [isDark, toggleTheme])
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useTheme requires a ThemeProvider')
  return context
}
