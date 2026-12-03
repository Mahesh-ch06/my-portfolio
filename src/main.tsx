import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import App from './App'
import { metaFor } from './lib/meta'
import { normalize } from './lib/router'
import './styles/index.css'

const root = document.getElementById('root')
if (root) {
  const path = normalize(window.location.pathname)
  const app = (
    <StrictMode>
      <App path={path} />
    </StrictMode>
  )
  // Hydrate only markup prerendered for this exact route. A host that falls back
  // to another page's HTML (or the dev server) gets a fresh client render instead.
  if (root.firstElementChild && root.dataset.path === path) hydrateRoot(root, app)
  else {
    root.textContent = ''
    document.title = metaFor(path).title
    createRoot(root).render(app)
  }
}
