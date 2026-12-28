import { useState, type FormEvent } from 'react'
import { Send } from 'lucide-react'
import { profile } from '../content/profile'

// Delivered by Web3Forms (the same public access key the site used before).
const ACCESS_KEY = '63fd6017-7d0b-452d-989b-935be400eea1'

type Status = 'idle' | 'sending' | 'sent' | 'error'

export default function ContactForm() {
  const [status, setStatus] = useState<Status>('idle')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (status === 'sending') return
    const form = event.currentTarget
    const data = new FormData(form)
    if (data.get('botcheck')) return
    data.set('access_key', ACCESS_KEY)
    data.set('from_name', 'Portfolio contact form')
    data.set('subject', 'Portfolio: ' + (data.get('topic') || 'Message'))
    setStatus('sending')
    try {
      const response = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        body: data,
      })
      const result = await response.json().catch(() => ({ success: false }))
      if (!response.ok || !result.success) throw new Error('Delivery failed')
      form.reset()
      setStatus('sent')
    } catch {
      setStatus('error')
    }
  }

  return (
    <form
      method="post"
      className="contact-form"
      onSubmit={submit}
      onInput={() => {
        if (status === 'sent' || status === 'error') setStatus('idle')
      }}
    >
      <div className="field-pair">
        <label className="field">
          <span>Name</span>
          <input name="name" autoComplete="name" required />
        </label>
        <label className="field">
          <span>Email</span>
          <input type="email" name="email" autoComplete="email" required />
        </label>
      </div>
      <label className="field">
        <span>Topic</span>
        <select name="topic" defaultValue="A role or internship">
          <option>A role or internship</option>
          <option>A question about a project</option>
          <option>Something else</option>
        </select>
      </label>
      <label className="field">
        <span>Message</span>
        <textarea name="message" rows={4} required />
      </label>
      <input
        type="checkbox"
        name="botcheck"
        className="visually-hidden"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
      />
      <div className="form-foot">
        <button className="btn btn-ink" type="submit" disabled={status === 'sending'}>
          {status === 'sending' ? 'Sending…' : 'Send message'}
          <Send size={15} aria-hidden="true" />
        </button>
        <p role="status" className={'form-status is-' + status}>
          {status === 'sent' && 'Sent. Thank you, I’ll reply by email.'}
          {status === 'error' && (
            <>
              That didn’t go through. Please email{' '}
              <a href={'mailto:' + profile.email}>{profile.email}</a> instead.
            </>
          )}
        </p>
      </div>
    </form>
  )
}
