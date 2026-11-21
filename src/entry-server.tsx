import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import App, { getPageForPath, staticPagePaths } from './App'

export { staticPagePaths }

export function render(path: string) {
  const { pageMetadata, structuredData } = getPageForPath(path)
  return {
    html: renderToString(<StrictMode><App initialPath={path} /></StrictMode>),
    metadata: pageMetadata,
    structuredData,
  }
}
