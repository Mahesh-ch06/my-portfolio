import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Command, Menu, Moon, Sun, X } from 'lucide-react'
import Monogram from './Monogram'
import ViewSwitch from './ViewSwitch'
import { useTheme } from '../contexts/ThemeContext'
import { href, useRouter } from '../lib/router'
import { profile } from '../content/profile'
import { navigation, openPalette } from '../lib/nav'

function ThemeButton() {
  const { isDark, toggleTheme } = useTheme()
  return (
    <button
      type="button"
      className="icon-button theme-button"
      onClick={toggleTheme}
      aria-label="Dark theme"
      aria-pressed={isDark}
    >
      <Sun className="icon-sun" size={18} aria-hidden="true" />
      <Moon className="icon-moon" size={18} aria-hidden="true" />
    </button>
  )
}

export default function Header() {
  const [open, setOpen] = useState(false)
  const [mac, setMac] = useState(true)
  const { path } = useRouter()
  const toggle = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    setMac(/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent))
  }, [])

  useEffect(() => setOpen(false), [path])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      toggle.current?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <header id="top" className={'site-header' + (open ? ' menu-open' : '')}>
      <div className="wrap header-row">
        <a className="brand" href={href('/')} aria-label="Chitikeshi Mahesh, home">
          <Monogram />
          <span className="brand-name">Chitikeshi Mahesh</span>
        </a>
        <nav className="primary-nav" aria-label="Primary">
          {navigation.map((item) => (
            <a key={item.path} href={href(item.path)}>
              {item.label}
            </a>
          ))}
        </nav>
        <div className="header-tools">
          <ViewSwitch id="header-view" />
          <button
            type="button"
            className="palette-button"
            onClick={openPalette}
            aria-keyshortcuts="Meta+K Control+K"
          >
            <Command size={15} aria-hidden="true" />
            <span className="palette-button-text">Quick actions</span>
            <kbd>{mac ? '⌘K' : 'Ctrl K'}</kbd>
          </button>
          <ThemeButton />
          <a className="btn btn-ink btn-small" href={profile.resume} target="_blank" rel="noopener">
            Résumé <ArrowUpRight size={15} aria-hidden="true" />
          </a>
          <button
            ref={toggle}
            type="button"
            className="icon-button menu-toggle"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label="Menu"
            onClick={() => setOpen(!open)}
          >
            {open ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>
      </div>
      <div id="mobile-menu" className="mobile-menu" hidden={!open}>
        <nav className="wrap" aria-label="Mobile">
          {navigation.map((item) => (
            <a key={item.path} href={href(item.path)} onClick={() => setOpen(false)}>
              {item.label}
            </a>
          ))}
        </nav>
        <div className="wrap mobile-tools">
          <ViewSwitch id="mobile-view" />
          <ThemeButton />
          <button
            type="button"
            className="palette-button"
            onClick={() => {
              setOpen(false)
              openPalette()
            }}
          >
            <Command size={15} aria-hidden="true" /> Quick actions
          </button>
        </div>
      </div>
    </header>
  )
}
