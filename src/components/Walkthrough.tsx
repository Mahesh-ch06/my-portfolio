import scenes from '../content/walkthrough.json'

export default function Walkthrough() {
  const media = import.meta.env.BASE_URL + 'media/sru-buddy'
  return (
    <section className="wrap walkthrough" id="walkthrough" aria-labelledby="walkthrough-heading">
      <div>
        <p className="eyebrow">One minute · Fictional applicant</p>
        <h2 id="walkthrough-heading">Why ask for marks twice?</h2>
        <p>Follow a student from an eligibility question to a scholarship check. See how SRU Buddy reuses the earlier score and how the workflow test checks that handoff.</p>
        <details>
          <summary>Read the transcript</summary>
          {scenes.map(scene => (
            <div key={scene.title}>
              <h3>{scene.title}</h3>
              <p><strong>{scene.speaker}</strong> · {scene.line}</p>
              <p>{scene.note}</p>
            </div>
          ))}
        </details>
      </div>
      <video controls playsInline preload="none" width={1152} height={720}
        poster={media + '.jpg'} src={media + '.mp4'} aria-label="SRU Buddy scholarship walkthrough, silent with on-screen text">
        <a href={media + '.mp4'}>Download the walkthrough</a>
      </video>
    </section>
  )
}
