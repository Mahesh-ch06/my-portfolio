import { useState, type FormEvent } from 'react'
import {
  ArrowUpRight,
  Download,
  Github,
  Linkedin,
  Mail,
  Phone,
} from 'lucide-react'
import { profile } from '../data/profile'

export default function Contact() {
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>(
    'idle',
  )
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (status === 'sending') return
    const form = event.currentTarget
    const data = new FormData(form)
    data.set('access_key', '63fd6017-7d0b-452d-989b-935be400eea1')
    data.set('from_name', 'Portfolio contact form')
    setStatus('sending')
    try {
      const response = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        body: data,
      })
      if (!response.ok || !(await response.json()).success)
        throw new Error('Delivery failed')
      form.reset()
      setStatus('sent')
    } catch {
      setStatus('error')
    }
  }
  return (
    <section id="contact" className="contact section">
      <div>
        <p className="kicker">
          <span className="dash" /> Contact
        </p>
        <h2>
          Get in touch<span>.</span>
        </h2>
        <p className="contact-lead">
          Have a role in mind, a question about a project, or something we could
          build together?
        </p>
        <a className="email" href={'mailto:' + profile.email}>
          {profile.email}
          <ArrowUpRight size={20} />
        </a>
        <div className="socials">
          <a href={profile.github}>
            <Github /> GitHub
          </a>
          <a href={profile.linkedin}>
            <Linkedin /> LinkedIn
          </a>
          <a href={profile.resume} download="Chitikeshi-Mahesh-Resume.pdf">
            <Download /> Résumé
          </a>
          <a href="tel:+917013295712">
            <Phone /> Call
          </a>
        </div>
      </div>
      <div className="message">
        <h3>Send a message</h3>
        <form
          onSubmit={submit}
          onChange={() => {
            if (status === 'sent' || status === 'error') setStatus('idle')
          }}
        >
          <div className="pair">
            <label>
              Your name
              <input name="name" autoComplete="name" required />
            </label>
            <label>
              Email address
              <input type="email" name="email" autoComplete="email" required />
            </label>
          </div>
          <label>
            Subject
            <input name="subject" required />
          </label>
          <label>
            Message
            <textarea name="message" rows={3} required />
          </label>
          <button
            className="btn primary"
            type="submit"
            disabled={status === 'sending'}
          >
            {status === 'sending' ? 'Sending…' : 'Send message'}
            <Mail size={16} />
          </button>
          <p role="status">
            {status === 'sent'
              ? 'Message sent. Thanks for getting in touch.'
              : status === 'error'
                ? 'Delivery failed. Please try again or use the email link.'
                : ''}
          </p>
        </form>
      </div>
    </section>
  )
}
