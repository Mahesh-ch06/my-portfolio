import { useEffect, useRef, type FormEvent } from 'react'
import { ArrowRight, Copy, Github, Linkedin, Phone, Send, X } from 'lucide-react'
import { profile } from '../content/profile'
import { work } from '../content/work'
import { projectTopic, useContact } from '../contexts/Contact'
import { copyText } from '../lib/hooks'
import CopyEmail from './CopyEmail'

export default function Contact() {
  const { processed, draft, open, setOpen, focusRequest, status, setStatus, suggestion, dirty, show, reset, update } = useContact()
  const form = useRef<HTMLFormElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const pending = status === 'sending'
  // Only builds with a configured server include this flag. Offline copies stay local.
  const canSend = open && !!document.querySelector('meta[name="portfolio-contact"][content="enabled"]')

  useEffect(() => {
    if (!open || !focusRequest || !form.current) return
    // A case CTA mounts this page with an existing focus request.
    if (processed.current === focusRequest) return
    const id = requestAnimationFrame(() => {
      processed.current = focusRequest
      const fields = form.current?.querySelectorAll<HTMLInputElement>('input[name=name],input[name=email]')
      const field = Array.from(fields ?? []).find(el => !el.value || !el.validity.valid) ?? form.current?.querySelector('textarea')
      field?.focus({ preventScroll: true })
      if (field && field.getBoundingClientRect().bottom > window.innerHeight)
        field.scrollIntoView({ block: 'center' })
    })
    return () => cancelAnimationFrame(id)
  }, [open, focusRequest, processed])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const data = new FormData(event.currentTarget)
    if (data.get('botcheck')) return
    if (!canSend) {
      const subject = [draft.topic, draft.project].filter(Boolean).join(' · ')
      const signature = [draft.name, draft.email].filter(Boolean).join(' · ')
      const message = [subject, draft.message, signature].filter(Boolean).join('\n\n')
      const copied = await copyText(message).catch(() => false)
      setStatus(copied ? 'copied' : 'copy-failed')
      return
    }
    setStatus('sending')
    try {
      const response = await fetch('/api/contact', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draft), signal: AbortSignal.timeout(15000),
      })
      if (!response.ok || !(await response.json()).success) throw new Error('Delivery failed')
      reset(true)
    } catch {
      setStatus('error')
    }
  }

  function close() {
    setOpen(false)
    trigger.current?.focus()
  }

  return (
    <section id="contact" className="wrap contact" aria-labelledby="contact-title">
      <div className="contact-grid">
        <div className="contact-direct">
          <h2 id="contact-title">Get in touch<span>.</span></h2>
          <p className="sec-lede">I’m open to {profile.seeking}. Have a role in mind or a question about my work?</p>
          <div className="email-row">
            <a className="contact-email" href={'mailto:' + profile.email}>{profile.email}</a>
            <CopyEmail className="copy-compact" />
          </div>
          <ul className="contact-links">
            <li><a href={profile.linkedin} target="_blank" rel="noopener"><Linkedin size={16} aria-hidden="true" /> LinkedIn</a></li>
            <li><a href={profile.github} target="_blank" rel="noopener"><Github size={16} aria-hidden="true" /> GitHub</a></li>
            <li><a href={profile.phoneHref}><Phone size={16} aria-hidden="true" />{profile.phone}</a></li>
          </ul>
        </div>
        <div className="contact-form-wrap js-only">
          <div className="write-panel" hidden={open}>
            <Send aria-hidden="true" className="post-icon" size={32} strokeWidth={1.6} />
            <div>
              <h3>Message me here</h3>
              <p>{status === 'sent' ? 'Message sent. Thank you!' : dirty ? 'Your draft is still here in this tab.' : 'Draft a question or tell me about a role.'}</p>
            </div>
          </div>
          <button ref={trigger} type="button" className="btn btn-blue message-toggle" aria-controls="compose" aria-expanded={open}
            onClick={() => open ? close() : show()}>
            {open ? <>Close form <X size={16} aria-hidden="true" /></> :
              <>{dirty ? 'Continue message' : 'Write a message'} <ArrowRight size={16} aria-hidden="true" /></>}
          </button>
          <form id="compose" className="contact-form" hidden={!open} ref={form} onSubmit={submit} method="post">
            {!canSend && <p className="draft-tip">Draft mode · Copy your message, then <a href={'mailto:' + profile.email}>open your email app</a> to send it.</p>}
            {suggestion && <p className="switch-question">Your earlier draft is open.{' '}
              <button type="button" onClick={() => update({ topic: projectTopic, project: suggestion })}>Change topic to {suggestion}</button>
            </p>}
            <div className="field-pair">
              <label className="field"><span>Name{!canSend && ' (optional)'}</span>
                <input name="name" maxLength={100} autoComplete="name" required={canSend} value={draft.name} disabled={pending} onChange={e => update({ name: e.target.value })} />
              </label>
              <label className="field"><span>Email{!canSend && ' (optional)'}</span>
                <input type="email" name="email" maxLength={254} autoComplete="email" required={canSend} value={draft.email} disabled={pending} onChange={e => update({ email: e.target.value })} />
              </label>
            </div>
            <div className={draft.topic === projectTopic ? 'field-pair' : undefined}>
              <label className="field"><span>Topic</span>
                <select name="topic" value={draft.topic} disabled={pending} onChange={e => update({ topic: e.target.value, project: '' })}>
                  <option>A role or internship</option><option>{projectTopic}</option><option>Something else</option>
                </select>
              </label>
              {draft.topic === projectTopic && <label className="field"><span>Project (optional)</span>
                <select name="project" value={draft.project} disabled={pending} onChange={e => update({ project: e.target.value })}>
                  <option value="">No specific project</option>
                  {work.map(p => <option key={p.slug}>{p.name}</option>)}
                </select>
              </label>}
            </div>
            <label className="field"><span>Message</span>
              <textarea name="message" maxLength={5000} rows={4} required disabled={pending} value={draft.message} onChange={e => update({message: e.target.value})} />
            </label>
            <input type="checkbox" name="botcheck" className="visually-hidden" tabIndex={-1} autoComplete="off" aria-hidden="true" />
            <div className="form-foot">
              <button className="btn btn-ink" type="submit" disabled={pending}>
                {canSend ? <>{pending ? 'Sending…' : 'Send message'} <Send size={15} aria-hidden="true" /></>
                  : <>Copy message <Copy size={15} aria-hidden="true" /></>}
              </button>
              {dirty && <button className="btn btn-quiet" type="button" disabled={pending} onClick={() => reset()}>Discard draft</button>}
              <p role="status" className={'form-status is-' + status}>
                {status === 'copied' && <>Copied. Paste it into <a href={'mailto:' + profile.email}>a new email</a> to send.</>}
                {status === 'copy-failed' && 'Select the message above and copy it manually.'}
                {status === 'sent' && 'Sent. Thank you, I’ll reply by email.'}
                {status === 'error' && <>That didn’t go through. Please try again or <a href={'mailto:' + profile.email}>email me</a>.</>}
              </p>
            </div>
          </form>
        </div>
      </div>
    </section>
  )
}
