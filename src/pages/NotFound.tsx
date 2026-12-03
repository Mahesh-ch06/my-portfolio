import { ArrowRight } from 'lucide-react'
import { href } from '../lib/router'
import { work } from '../content/work'

export default function NotFound() {
  return (
    <section className="wrap not-found" aria-labelledby="nf-title">
      <p className="sec-num">404</p>
      <h1 id="nf-title">This page isn’t here.</h1>
      <p className="sec-lede">The link may be old. These are worth your time instead:</p>
      <ul className="nf-list">
        {work.map((w) => (
          <li key={w.slug}>
            <a href={href('/work/' + w.slug)}>
              {w.name} <ArrowRight size={16} aria-hidden="true" />
            </a>
            <span>{w.oneLiner}</span>
          </li>
        ))}
      </ul>
      <a className="btn btn-ink" href={href('/')}>
        Back to the home page
      </a>
    </section>
  )
}
