// A compact decision record: what was decided, and why.
export function Decision({ title, choice, why }: { title: string; choice: string; why: string }) {
  return (
    <article className="decision">
      <h3>{title}</h3>
      <dl>
        <div>
          <dt>Decision</dt>
          <dd>{choice}</dd>
        </div>
        <div>
          <dt>Why</dt>
          <dd>{why}</dd>
        </div>
      </dl>
    </article>
  )
}
