import { ArrowUp } from 'lucide-react'
import Monogram from './Monogram'
import { ResumeLink } from './ResumeViewer'
import { education, profile } from '../content/profile'

const updated = new Date(__BUILD_DATE__ + 'T00:00:00Z').toLocaleDateString('en-GB', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap footer-grid">
        <div className="footer-sign">
          <Monogram size={30} />
          <p>
            <strong>{profile.name}</strong>
            <span>
              {profile.headline} · SR University, graduating {education.graduation}
            </span>
          </p>
        </div>
        <ul className="footer-links" aria-label="Elsewhere">
          <li>
            <a href={'mailto:' + profile.email}>Email</a>
          </li>
          <li>
            <a href={profile.linkedin} target="_blank" rel="noopener">
              LinkedIn
            </a>
          </li>
          <li>
            <a href={profile.github} target="_blank" rel="noopener">
              GitHub
            </a>
          </li>
          <li>
            <ResumeLink>Résumé</ResumeLink>
          </li>
        </ul>
        <div className="footer-meta">
          <p>
            Built with React and TypeScript · Updated {updated}.
          </p>
          <a className="text-link" href="#top">
            Back to top <ArrowUp size={14} aria-hidden="true" />
          </a>
        </div>
      </div>
    </footer>
  )
}
