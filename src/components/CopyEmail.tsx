import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { copyText } from '../lib/hooks'
import { useToast } from '../lib/toast'
import { profile } from '../content/profile'

export default function CopyEmail({ className = 'btn btn-quiet' }: { className?: string }) {
  const [copied, setCopied] = useState(false)
  const toast = useToast()
  return (
    <button
      type="button"
      aria-label={copied ? 'Copied' : 'Copy email'}
      title={copied ? 'Copied' : 'Copy email'}
      className={className + ' js-only'}
      onClick={async () => {
        if (!(await copyText(profile.email))) return
        setCopied(true)
        toast('Email address copied')
        window.setTimeout(() => setCopied(false), 2000)
      }}
    >
      {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
      <span>{copied ? 'Copied' : 'Copy email'}</span>
    </button>
  )
}
