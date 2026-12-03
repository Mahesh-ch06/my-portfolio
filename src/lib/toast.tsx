import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { Check } from 'lucide-react'

const ToastContext = createContext<(message: string) => void>(() => {})

export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState('')
  const [visible, setVisible] = useState(false)
  const timer = useRef<number>()

  const show = useCallback((next: string) => {
    window.clearTimeout(timer.current)
    setMessage(next)
    setVisible(true)
    timer.current = window.setTimeout(() => setVisible(false), 2400)
  }, [])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className={'toast' + (visible ? ' is-visible' : '')} role="status" aria-live="polite">
        {message && (
          <>
            <Check size={16} aria-hidden="true" />
            {message}
          </>
        )}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  return useContext(ToastContext)
}
