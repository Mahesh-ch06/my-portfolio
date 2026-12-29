import scenes from '../content/walkthrough.json'

// Keep the transcript as an alternative to stepping through the example.
export default function Walkthrough() {
  return (
    <details className="walkthrough" id="transcript">
      <summary>Read the scholarship walkthrough</summary>
      {scenes.map(scene => (
        <div key={scene.title}>
          <h3>{scene.title}</h3>
          <p><strong>{scene.speaker}</strong> · {scene.line}</p>
          <p>{scene.note}</p>
        </div>
      ))}
    </details>
  )
}
