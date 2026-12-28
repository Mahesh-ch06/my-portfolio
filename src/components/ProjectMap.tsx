import { ArrowUpRight, CalendarDays, MessagesSquare, Search, Users } from 'lucide-react'
import campus from '../assets/campus-1448.webp'
import campusSmall from '../assets/campus-768.webp'
import { work, type FigureKind } from '../content/work'
import { href } from '../lib/router'

const places = {
  trace: { name: 'SRU Buddy', place: 'Admissions', Icon: MessagesSquare },
  campus: { name: 'CampusOS', place: 'Classrooms', Icon: CalendarDays },
  club: { name: 'AI & ML Club', place: 'Auditorium', Icon: Users },
  match: { name: 'UniSyntx', place: 'Lost and found', Icon: Search },
}

export function ProjectIcon({ kind }: { kind: FigureKind }) {
  const { Icon } = places[kind]
  return <span className="project-icon" aria-hidden="true"><Icon size={17} strokeWidth={2.2} /></span>
}

export default function ProjectMap() {
  return (
    <nav className="map" aria-label="Illustrated campus project map">
      <div className="map-note" aria-hidden="true">
        Pick a project
        <svg viewBox="0 0 75 40" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 3C8 21 45 32 47 17C49 3 14 20 66 35M59 24L68 36L54 37" />
        </svg>
      </div>
      <img className="map-model" src={campus}
        srcSet={`${campusSmall} 768w, ${campus} 1448w`}
        sizes="(max-width: 839px) min(89vw, 600px), (max-width: 1370px) 50vw, 680px"
        alt="" width="1448" height="1086" />
      {work.map(({ slug, name, figure }) => (
        <a className="map-pin" data-kind={figure} key={slug} href={href('/work/' + slug)}
          aria-label={`${name} · ${places[figure].place} · Read case study`}>
          <span className="pin-stem" aria-hidden="true" />
          <span className="pin-tag">
            <ProjectIcon kind={figure} />
            {places[figure].name}
            <ArrowUpRight className="pin-arrow" size={15} aria-hidden="true" />
          </span>
        </a>
      ))}
    </nav>
  )
}
