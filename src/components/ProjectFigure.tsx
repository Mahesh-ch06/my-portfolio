import type { CaseStudy } from '../content/work'
import Trace from './figures/Trace'
import CampusGrid from './figures/CampusGrid'
import { ClubFlow, MatchFlow } from './figures/Flows'

export function Screenshot({ study, number, eager = false }: { study: CaseStudy; number: number; eager?: boolean }) {
  if (!study.image) return null
  const { src, width, height, alt, caption } = study.image
  return (
    <figure className="fig shot">
      <div className="fig-plate shot-plate">
        <img
          src={src}
          width={width}
          height={height}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
        />
      </div>
      <figcaption>
        <span className="fig-num">Fig. {number}</span> {caption}
      </figcaption>
    </figure>
  )
}

export default function ProjectFigure({ study, number }: { study: CaseStudy; number: number }) {
  switch (study.figure) {
    case 'trace':
      return <Trace />
    case 'campus':
      return <CampusGrid number={number} />
    case 'club':
      return <ClubFlow number={number} />
    case 'match':
      return <MatchFlow number={number} />
  }
}
