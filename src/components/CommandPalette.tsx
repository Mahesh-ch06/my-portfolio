import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  Code2,
  Copy,
  CornerDownLeft,
  Download,
  FileText,
  Github,
  Linkedin,
  Mail,
  Moon,
  Printer,
  Search,
  Users,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { achievements, credential } from '../content/record'
import { profile, internship } from '../content/profile'
import { work } from '../content/work'
import { useTheme } from '../contexts/ThemeContext'
import { copyText } from '../lib/hooks'
import { href, useRouter } from '../lib/router'
import { useToast } from '../lib/toast'
import { useView } from '../lib/view'
import { navigation, openResume } from '../lib/nav'
import { printBrief } from '../lib/print'

// Quick actions (⌘K / Ctrl K / "/"): an honest replacement for a fake chatbot.

interface Action {
  id: string
  group: string
  label: string
  hint?: string
  icon: LucideIcon
  keywords?: string
  run: () => void
}

function openExternal(url: string) {
  window.open(url, '_blank', 'noopener')
}

export default function CommandPalette() {
  const dialog = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const { navigate } = useRouter()
  const { isDark, toggleTheme } = useTheme()
  const { view, setView } = useView()
  const toast = useToast()

  const actions = useMemo<Action[]>(
    () => [
      {
        id: 'resume',
        group: 'Hire',
        label: 'View résumé',
        icon: FileText,
        keywords: 'cv resume pdf open read',
        run: openResume,
      },
      {
        id: 'download',
        group: 'Hire',
        label: 'Download résumé',
        icon: Download,
        keywords: 'cv resume pdf save',
        run: () => {
          const link = document.createElement('a')
          link.href = profile.resume
          link.download = profile.resumeDownloadName
          link.click()
        },
      },
      {
        id: 'print-brief',
        group: 'Hire',
        label: 'Print one-page brief',
        icon: Printer,
        keywords: 'print pdf summary sheet cv',
        run: printBrief,
      },
      {
        id: 'copy-email',
        group: 'Hire',
        label: 'Copy email address',
        hint: profile.email,
        icon: Copy,
        keywords: 'mail contact',
        run: async () => {
          if (await copyText(profile.email)) toast('Email address copied')
        },
      },
      {
        id: 'email',
        group: 'Hire',
        label: 'Write an email',
        icon: Mail,
        keywords: 'contact mail',
        run: () => {
          window.location.href = 'mailto:' + profile.email
        },
      },
      {
        id: 'linkedin',
        group: 'Hire',
        label: 'LinkedIn',
        icon: Linkedin,
        run: () => openExternal(profile.linkedin),
      },
      {
        id: 'github',
        group: 'Hire',
        label: 'GitHub',
        hint: profile.githubHandle,
        icon: Github,
        keywords: 'code source',
        run: () => openExternal(profile.github),
      },
      {
        id: 'internship',
        group: 'Experience',
        label: internship.organization,
        hint: internship.title,
        keywords: 'work internship',
        icon: Users,
        run: () => navigate(href('/#experience')),
      },
      ...achievements.map(a => ({
        id: a.id,
        group: 'Experience',
        label: a.name,
        hint: a.result,
        keywords: a.year + ' ' + a.detail + ' ' + a.id,
        icon: ArrowRight,
        run: () => navigate(href('/#' + a.id)),
      })),
      {
        id: 'leadership',
        group: 'Experience',
        label: 'Leadership',
        hint: 'AI & ML Club',
        icon: Users,
        keywords: 'president club events workshops student teams',
        run: () => navigate(href('/leadership')),
      },
      {
        id: 'workflow',
        group: 'Projects',
        label: 'SRU Buddy · Saved marks',
        hint: 'Workflow test',
        icon: Code2,
        keywords: 'rag test scholarship retrieval eligibility',
        run: () => navigate(href('/work/sru-buddy') + '#validation'),
      },
      ...work.map((study) => ({
        id: 'work-' + study.slug,
        group: 'Projects',
        label: study.name,
        hint: study.kicker,
        icon: ArrowRight,
        keywords: study.stack.join(' ') + ' ' + study.oneLiner,
        run: () => navigate(href('/work/' + study.slug)),
      })),
      {
        id: 'sru-live',
        group: 'Projects',
        label: 'Open SRU Buddy on sru.edu.in',
        icon: ArrowUpRight,
        keywords: 'live demo official',
        run: () => openExternal('https://sru.edu.in/sru-buddy-widget/'),
      },
      {
        id: 'credential',
        group: 'Credentials',
        label: credential,
        icon: FileText,
        keywords: 'azure microsoft certificate ai900 ai 900',
        run: () => openResume('credentials'),
      },
      {
        id: 'resume-skills',
        group: 'Credentials',
        label: 'Résumé skills',
        hint: 'Java · Python · SQL',
        icon: FileText,
        keywords: 'javascript databases scikit-learn pandas numpy',
        run: () => openResume('skills'),
      },
      {
        id: 'practice',
        group: 'Go to',
        label: 'Skills in practice',
        icon: Code2,
        keywords: 'rag express react',
        run: () => navigate(href('/#skills')),
      },
      ...navigation.map((item) => ({
        id: 'nav-' + item.path,
        group: 'Go to',
        label: item.label,
        icon: ArrowRight,
        run: () => navigate(href(item.path)),
      })),
      {
        id: 'view',
        group: 'Preferences',
        label: view === 'engineer' ? 'View as recruiter' : 'View as engineer',
        hint: view === 'engineer' ? 'Shorter summaries' : 'Show architecture and decisions',
        icon: view === 'engineer' ? Users : Code2,
        keywords: 'depth detail technical',
        run: () => setView(view === 'engineer' ? 'recruiter' : 'engineer'),
      },
      {
        id: 'theme',
        group: 'Preferences',
        label: isDark ? 'Switch to light theme' : 'Switch to dark theme',
        icon: Moon,
        keywords: 'dark light mode',
        run: toggleTheme,
      },
    ],
    [navigate, toast, view, setView, isDark, toggleTheme],
  )

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return actions
    return actions.filter((a) =>
      (a.label + ' ' + a.group + ' ' + (a.hint || '') + ' ' + (a.keywords || ''))
        .toLowerCase()
        .includes(q),
    )
  }, [actions, query])

  useEffect(() => {
    const open = () => {
      if (document.querySelector('dialog[open]')) return
      setQuery('')
      setActive(0)
      dialog.current?.showModal()
      input.current?.focus()
    }
    const onKey = (event: globalThis.KeyboardEvent) => {
      const typing = (event.target as HTMLElement | null)?.closest?.('input, textarea, select, [contenteditable="true"]')
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        if (dialog.current?.open) dialog.current.close()
        else open()
      } else if (event.key === '/' && !typing && !dialog.current?.open) {
        event.preventDefault()
        open()
      }
    }
    window.addEventListener('palette:open', open)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('palette:open', open)
      window.removeEventListener('keydown', onKey)
    }
  }, [])

  useEffect(() => setActive(0), [query])

  useEffect(() => {
    list.current
      ?.querySelector(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: 'nearest' })
  }, [active, query])

  function run(action: Action | undefined) {
    if (!action) return
    dialog.current?.close()
    action.run()
  }

  function onKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActive((i) => (results.length ? (i + 1) % results.length : 0))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((i) => (results.length ? (i - 1 + results.length) % results.length : 0))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      run(results[active])
    }
  }

  let lastGroup = ''
  return (
    <dialog
      ref={dialog}
      className="palette"
      aria-label="Quick actions"
      onClick={(event) => {
        if (event.target === dialog.current) dialog.current?.close()
      }}
    >
      <div className="palette-search">
        <Search size={18} aria-hidden="true" />
        <input
          ref={input}
          role="combobox"
          aria-expanded="true"
          aria-controls="palette-list"
          aria-activedescendant={results[active] ? 'palette-' + results[active].id : undefined}
          aria-autocomplete="list"
          aria-label="Search actions"
          placeholder="Search skills, projects, actions…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={onKey}
          autoComplete="off"
          spellCheck={false}
        />
        <kbd>Esc</kbd>
      </div>
      <ul id="palette-list" ref={list} role="listbox" aria-label="Actions" className="palette-list">
        {results.length === 0 && (
          <li className="palette-empty" role="presentation">
            No matches. Try “résumé”, “SRU” or “email”.
          </li>
        )}
        {results.map((action, index) => {
          const Icon = action.icon
          const heading = action.group !== lastGroup ? action.group : ''
          lastGroup = action.group
          return (
            <li key={action.id} role="presentation">
              {heading && (
                <span className="palette-group" aria-hidden="true">
                  {heading}
                </span>
              )}
              <div
                id={'palette-' + action.id}
                role="option"
                aria-selected={index === active}
                data-index={index}
                className="palette-option"
                onPointerMove={() => setActive(index)}
                onClick={() => run(action)}
              >
                <Icon size={16} aria-hidden="true" />
                <span className="palette-label">{action.label}</span>
                {action.hint && <span className="palette-hint">{action.hint}</span>}
                {index === active && (
                  <CornerDownLeft className="palette-enter" size={14} aria-hidden="true" />
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </dialog>
  )
}
