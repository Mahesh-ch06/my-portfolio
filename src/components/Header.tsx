import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Menu, Moon, Search, Sun, X } from 'lucide-react'
import Monogram from './Monogram'
import { ResumeLink } from './ResumeViewer'
import { useTheme } from '../contexts/ThemeContext'
import { href, useRouter } from '../lib/router'
import { navigation, openPalette } from '../lib/nav'
import { profile } from '../content/profile'

export default function Header() {
  const [open, setOpen] = useState(false)
  const { isDark, toggleTheme } = useTheme()
  const { path } = useRouter()
  const toggle = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      toggle.current?.focus()
    }
    const dismiss = (e: Event) => {
      if (!(e.target instanceof Element && e.target.closest('.site-header'))) setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('focusin', dismiss)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('focusin', dismiss)
    }
  }, [open])

  return (
    <header id="top" className={'site-header' + (open ? ' menu-open' : '')}>
      <div className="wrap header-row">
        <a className="brand" href={href('/')} aria-label={profile.name + ', home'} onClick={() => setOpen(false)}>
          <span className="brand-mark"><Monogram size={37} /></span>
          <span className="brand-name">{profile.firstName}<span>.</span></span>
        </a>
        <nav className="primary-nav" aria-label="Primary">
          {navigation.map((item) => (
            <a key={item.path} href={href(item.path)}
              aria-current={path.startsWith('/work/') && item.path === '/#work' ? 'location' : undefined}>
              {item.label}
            </a>
          ))}
        </nav>
        <div className="header-tools">
          <button type="button" id="search" className="icon-button search-button js-only" aria-label="Quick actions"
            title="Quick actions (Ctrl or ⌘ K)" aria-keyshortcuts="Meta+K Control+K"
            onClick={() => { setOpen(false); openPalette() }}>
            <Search size={19} aria-hidden="true" />
          </button>
          <button type="button" className="icon-button theme-button js-only" onClick={toggleTheme}
            aria-label="Dark theme" aria-pressed={isDark}>
            <Sun className="icon-sun" size={19} aria-hidden="true" />
            <Moon className="icon-moon" size={19} aria-hidden="true" />
          </button>
          <ResumeLink className="btn btn-ink btn-small" onClick={() => setOpen(false)}>
            Résumé <ArrowUpRight size={16} aria-hidden="true" />
          </ResumeLink>
          <button ref={toggle} type="button" className="icon-button menu-toggle js-only"
            aria-expanded={open} aria-controls="mobile-menu" aria-label="Menu" onClick={() => setOpen(!open)}>
            {open ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
          </button>
        </div>
      </div>
      <nav className="mobile-menu wrap" aria-label="Mobile" id="mobile-menu" hidden={!open}>
        {navigation.map((item) => (
          <a key={item.path} href={href(item.path)} onClick={() => setOpen(false)}>{item.label}</a>
        ))}
        <button type="button" onClick={() => { setOpen(false); toggle.current?.focus(); openPalette() }}>Search &amp; shortcuts</button>
      </nav>
    </header>
  )
}
