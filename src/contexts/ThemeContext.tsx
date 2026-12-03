import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

interface ThemeContextType {
  isDark: boolean
  toggleTheme: () => void
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined)
const systemQuery = '(prefers-color-scheme: dark)'

function readPreference(): boolean | null {
  try {
    const preference = localStorage.getItem('theme')
    if (preference === 'dark') return true
    if (preference === 'light') return false
  } catch {
    // Some browsers disable storage for local HTML previews.
  }
  return null
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreference] = useState(readPreference)
  const [systemDark, setSystemDark] = useState(() => matchMedia(systemQuery).matches)
  const isDark = preference ?? systemDark

  useLayoutEffect(() => {
    document.documentElement.classList.toggle('dark', isDark)
  }, [isDark])

  useEffect(() => {
    const query = matchMedia(systemQuery)
    const sync = () => setSystemDark(query.matches)
    sync()
    query.addEventListener('change', sync)
    return () => query.removeEventListener('change', sync)
  }, [])

  const toggleTheme = useCallback(() => {
    const next = !isDark
    try {
      localStorage.setItem('theme', next ? 'dark' : 'light')
    } catch {
      // Keep the choice for this visit when persistent storage is unavailable.
    }
    setPreference(next)
  }, [isDark])

  const value = useMemo(() => ({ isDark, toggleTheme }), [isDark, toggleTheme])
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useTheme requires a ThemeProvider')
  return context
}
