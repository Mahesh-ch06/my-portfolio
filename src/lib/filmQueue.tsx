import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'

type Queue = {
  first?: string
  join: (id: string, priority?: boolean) => void
  leave: (id: string) => void
}

const QueueContext = createContext<Queue | null>(null)

// On a wide screen two project films can be in view. Give each a turn,
// with an explicit play request taking priority over automatic playback.
export function FilmQueue({ children }: { children: ReactNode }) {
  const [queue, setQueue] = useState<string[]>([])
  const join = useCallback((id: string, priority = false) => {
    setQueue(list => priority ? [id, ...list.filter(x => x !== id)] : list.includes(id) ? list : [...list, id])
  }, [])
  const leave = useCallback((id: string) => setQueue(list => list.filter(x => x !== id)), [])
  return (
    <QueueContext.Provider value={{ first: queue[0], join, leave }}>
      {children}
    </QueueContext.Provider>
  )
}

export function useFilmTurn(id: string, enabled: boolean) {
  const queue = useContext(QueueContext)
  const { join, leave } = queue ?? {}
  useEffect(() => {
    if (!enabled || !join || !leave) return
    join(id)
    return () => leave(id)
  }, [id, enabled, join, leave])
  return {
    active: enabled && (!queue || queue.first === id),
    takeTurn: () => join?.(id, true),
  }
}
