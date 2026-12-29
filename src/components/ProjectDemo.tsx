import type { FigureKind } from '../content/work'
import Admissions from './demos/Admissions'
import Schedule from './demos/Schedule'
import Match from './demos/Match'
import Teamwork from './demos/Teamwork'

export default function ProjectDemo({ kind }: { kind: FigureKind | 'club' }) {
  switch (kind) {
    case 'trace': return <Admissions />
    case 'campus': return <Schedule />
    case 'match': return <Match />
    case 'club': return <Teamwork />
  }
}
