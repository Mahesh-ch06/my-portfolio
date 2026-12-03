import type { CSSProperties } from 'react'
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
          // A definite width from the known ratio, so the box is the right size before
          // the lazy image arrives (width: auto would collapse it and shift the page).
          style={{ '--shot-ratio': width / height } as CSSProperties}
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
