import { Lock } from 'lucide-react'

export function ClubFlow({ number }: { number: number }) {
  return (
    <figure className="fig flow">
      <div className="fig-plate">
        <p className="flow-before">
          <span className="flow-tag">Before</span>
          <s>Spreadsheets passed between organisers</s>
        </p>
        <ol className="flow-line" aria-label="After: how a registration flows through the platform">
          <li>
            <span className="flow-k">Student</span>Registers for an event
          </li>
          <li>
            <span className="flow-k">Next.js</span>Club website
          </li>
          <li>
            <span className="flow-k">Express</span>REST API
          </li>
          <li className="flow-guard">
            <span className="flow-k">
              <Lock size={12} aria-hidden="true" /> Row-level security
            </span>
            PostgreSQL on Supabase
          </li>
          <li>
            <span className="flow-k">Organisers</span>Track activity
          </li>
        </ol>
      </div>
      <figcaption>
        <span className="fig-num">Fig. {number}</span> Diagram: registrations moved from spreadsheets to PostgreSQL, with access rules in the database.
      </figcaption>
    </figure>
  )
}

export function MatchFlow({ number }: { number: number }) {
  return (
    <figure className="fig flow match">
      <div className="fig-plate">
        <div className="match-grid">
          <div className="match-node match-lost">
            <span className="flow-k">Report</span>Lost item
          </div>
          <div className="match-node match-found">
            <span className="flow-k">Report</span>Found item
          </div>
          <div className="match-node match-pair">
            <span className="flow-k">Suggest</span>Potential match
          </div>
          <div className="match-node match-claim flow-guard">
            <span className="flow-k">
              <Lock size={12} aria-hidden="true" /> Firebase Auth + roles
            </span>
            Claim the item
          </div>
          <div className="match-node match-store">
            <span className="flow-k">MongoDB</span>Users · items · claims
          </div>
        </div>
      </div>
      <figcaption>
        <span className="fig-num">Fig. {number}</span> Diagram: how a lost report and a found report are matched, and who can act on a claim.
      </figcaption>
    </figure>
  )
}
