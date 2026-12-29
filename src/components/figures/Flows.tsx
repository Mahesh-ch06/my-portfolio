import { Lock } from 'lucide-react'

export function MatchFlow({ number }: { number: number }) {
  return (
    <figure className="fig flow match">
      <div className="fig-plate">
        <div className="match-grid" role="list" aria-label="How a claim moves through the app">
          <div role="listitem" className="match-node match-lost">
            <span className="flow-k">Report</span><span className="visually-hidden">: </span>Lost item
          </div>
          <div role="listitem" className="match-node match-found">
            <span className="flow-k">Report</span><span className="visually-hidden">: </span>Found item
          </div>
          <div role="listitem" className="match-node match-pair">
            <span className="flow-k">Suggest</span><span className="visually-hidden">: </span>Potential match
          </div>
          <div role="listitem" className="match-node match-claim flow-guard">
            <span className="flow-k">
              <Lock size={12} aria-hidden="true" /> Clerk identity + finder review
            </span><span className="visually-hidden">: </span>
            Review the claim
          </div>
          <div role="listitem" className="match-node match-store">
            <span className="flow-k">Supabase</span><span className="visually-hidden">: </span>Claims and pickup history
          </div>
        </div>
      </div>
      <figcaption>
        <span className="fig-num">Fig. {number}</span> A suggested match still needs the finder’s approval before pickup.
      </figcaption>
    </figure>
  )
}
