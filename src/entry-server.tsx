import { renderToString } from 'react-dom/server'
import App from './App'

export { headTags, routes } from './lib/meta'

export function render(path: string) {
  return renderToString(<App path={path} />)
}
