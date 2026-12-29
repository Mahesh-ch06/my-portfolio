import { createContext, useContext, useRef, useState, type ReactNode } from 'react'

export const projectTopic = 'A question about a project'
const blank = { name: '', email: '', topic: 'A role or internship', project: '', message: '' }
type Status = 'idle' | 'sending' | 'sent' | 'error' | 'copied' | 'copy-failed'

// The provider stays mounted between routes. Drafts never enter history or storage.
function useDraft() {
  const [draft, setDraft] = useState(blank)
  const [open, setOpen] = useState(false)
  const [focusRequest, setFocusRequest] = useState(0)
  const processed = useRef(0)
  const [status, setStatus] = useState<Status>('idle')
  const [suggestion, setSuggestion] = useState('')
  const dirty = !!(draft.name || draft.email || draft.message || draft.topic !== blank.topic || draft.project)

  function update(fields: Partial<typeof blank>) {
    if (status === 'sending') return
    setStatus('idle')
    setDraft(current => ({ ...current, ...fields }))
    if ('project' in fields || 'topic' in fields) setSuggestion('')
  }

  function show(project?: string) {
    if (project && status !== 'sending') {
      if (dirty && project !== draft.project) setSuggestion(project)
      else update({ topic: projectTopic, project })
    }
    setOpen(true)
    setFocusRequest(n => n + 1)
  }

  function reset(sent = false) {
    setDraft(blank)
    setSuggestion('')
    setStatus(sent ? 'sent' : 'idle')
    if (!sent) setFocusRequest(n => n + 1)
  }
  return { processed, draft, open, setOpen, focusRequest, status, setStatus, suggestion, dirty, show, reset, update }
}

const DraftContext = createContext<ReturnType<typeof useDraft> | null>(null)

export function ContactProvider({ children }: { children: ReactNode }) {
  const value = useDraft()
  return <DraftContext.Provider value={value}>{children}</DraftContext.Provider>
}

export function useContact() {
  const context = useContext(DraftContext)
  if (!context) throw new Error('Missing ContactProvider')
  return context
}
