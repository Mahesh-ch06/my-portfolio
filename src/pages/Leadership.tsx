import { ArrowLeft, ArrowRight } from 'lucide-react'
import { ProjectIcon } from '../components/ProjectMap'
import ProjectDemo from '../components/ProjectDemo'
import { club } from '../content/profile'
import { href, useRouter } from '../lib/router'

export default function Leadership() {
  const { origin } = useRouter()
  const fromAbout = origin === 'reply-link-team' || origin === 'club-story'
  const back = fromAbout ? '/#about' : '/#pin-club'
  return (
    <article className="case leadership" aria-labelledby="leadership-title">
      <div className="case-bar wrap">
        <a className="back-link" data-return={fromAbout || origin === 'pin-club' || undefined} href={href(back)}>
          <ArrowLeft size={15} aria-hidden="true" /> {fromAbout ? 'Back to About' : 'Back to campus'}
        </a>
      </div>
      <header className="case-hero wrap story-hero" data-kind="club">
        <div className="case-hero-main">
          <div className="case-heading">
            <p className="case-kicker"><ProjectIcon kind="club" /> {club.organization}</p>
            <h1 className="case-title" id="leadership-title">Leadership</h1>
            <p className="case-one">As club president, I led the technical, design and outreach teams at SR University.</p>
            <p id="attendance" className="lead-decision">
              <strong>How I tracked attendance</strong>
              I kept registration and event check-in separate. That let us compare how many students signed up with how many came to the workshop.
            </p>
          </div>
          <ProjectDemo kind="club" />
          <dl className="meta-list case-meta">
            <div><dt>Term</dt><dd>{club.period}</dd></div>
            <div><dt>Club community</dt><dd>{club.students} students</dd></div>
            <div className="meta-stack"><dt>Events organised</dt><dd>{club.events} workshops, hackathons and guest talks</dd></div>
          </dl>
        </div>
      </header>
      <div className="wrap case-body">
        <section className="case-sec" aria-labelledby="teams">
          <h2 id="teams">Working across teams</h2>
          <div className="prose">
            <p>
              Organising a workshop meant connecting the people who prepared the technical
              session with those who designed the materials and reached out to students.
              My role was to bring those teams together, from the first announcement
              through the event itself.
            </p>
          </div>
        </section>
        <a className="reading-link" href={href('/#experience')}>More about my experience <ArrowRight size={16} aria-hidden="true" /></a>
      </div>
    </article>
  )
}
