import { ArrowLeft, ArrowRight } from 'lucide-react'
import { ProjectIcon } from '../components/ProjectMap'
import ProjectDemo from '../components/ProjectDemo'
import { club } from '../content/profile'
import { href } from '../lib/router'

export default function Leadership() {
  return (
    <article className="case leadership" aria-labelledby="leadership-title">
      <div className="case-bar wrap">
        <a className="back-link" href={href('/')}>
          <ArrowLeft size={15} aria-hidden="true" /> Back to campus
        </a>
      </div>
      <header className="case-hero wrap story-hero" data-kind="club">
        <div className="case-hero-main">
          <div className="case-heading">
            <p className="case-kicker"><ProjectIcon kind="club" /> {club.organization}</p>
            <h1 className="case-title" id="leadership-title">Leadership</h1>
            <p className="case-one">As club president, I led the technical, design and outreach teams at SR University.</p>
          </div>
          <ProjectDemo kind="club" />
          <dl className="meta-list case-meta">
            <div><dt>Term</dt><dd>{club.period}</dd></div>
            <div><dt>Community</dt><dd>{club.students} students</dd></div>
            <div className="meta-stack"><dt>Events</dt><dd>{club.events} workshops, hackathons and guest talks</dd></div>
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
        <section className="case-sec" aria-labelledby="attendance">
          <h2 id="attendance">Who actually attended?</h2>
          <div className="prose">
            <p>
              A sign-up tells us who plans to attend. It can’t tell us who was in the room.
              I kept registration and attendance separate so organisers could see both
              when they reviewed an event.
            </p>
            <p><a href={href('/#about')}>More about my experience <ArrowRight size={16} aria-hidden="true" /></a></p>
          </div>
        </section>
      </div>
    </article>
  )
}
