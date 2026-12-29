import { ArrowUp } from 'lucide-react'
import { profileReviewed } from '../content/record'
import { useRouter } from '../lib/router'
import Monogram from './Monogram'
import { ResumeLink } from './ResumeViewer'
import { education, profile } from '../content/profile'

const updated = new Date(profileReviewed + 'T00:00:00Z').toLocaleDateString('en-GB', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

export default function Footer() {
  const home = useRouter().path === '/'
  return (
    <footer className="site-footer">
      <div className={'wrap footer-grid' + (home ? ' compact-footer' : '')}>
        <div className="footer-sign">
          <Monogram size={30} />
          <p>
            <strong>{profile.name}</strong>
            {!home && <span>{profile.headline} · SR University, graduating {education.graduation}</span>}
          </p>
        </div>
        {!home && <ul className="footer-links" aria-label="Elsewhere">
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
        </ul>}
        <div className="footer-meta">
          <p>
            Profile reviewed {updated}.
          </p>
          <a className="text-link" href="#top">
            Back to top <ArrowUp size={14} aria-hidden="true" />
          </a>
        </div>
      </div>
    </footer>
  )
}
