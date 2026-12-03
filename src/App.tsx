import { useEffect } from 'react'
import { Analytics } from '@vercel/analytics/react'
import IntroAnimation from './components/IntroAnimation'
import Header from './components/Header'
import Footer from './components/Footer'
import CommandPalette from './components/CommandPalette'
import ResumeViewer from './components/ResumeViewer'
import Home from './pages/Home'
import CaseStudyPage from './pages/CaseStudy'
import NotFound from './pages/NotFound'
import { ThemeProvider } from './contexts/ThemeContext'
import { ToastProvider } from './lib/toast'
import { ViewProvider } from './lib/view'
import { RouterProvider, matchRoute, useRouter } from './lib/router'
import { metaFor } from './lib/meta'
import { findWork } from './content/work'

function Page() {
  const { path } = useRouter()
  const route = matchRoute(path)

  useEffect(() => {
    const meta = metaFor(path)
    document.title = meta.title
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute('content', meta.description)
  }, [path])

  if (route.name === 'home') return <Home />
  if (route.name === 'work') {
    const study = findWork(route.slug)
    if (study) return <CaseStudyPage key={study.slug} study={study} />
  }
  return <NotFound />
}

export default function App({ path }: { path: string }) {
  return (
    <RouterProvider initialPath={path}>
      <ThemeProvider>
        <ViewProvider>
          <ToastProvider>
            <IntroAnimation />
            <a className="skip-link" href="#main">
              Skip to content
            </a>
            <Header />
            <main id="main" tabIndex={-1}>
              <Page />
            </main>
            <Footer />
            <CommandPalette />
            <ResumeViewer />
            {import.meta.env.VITE_VERCEL_ANALYTICS && <Analytics />}
          </ToastProvider>
        </ViewProvider>
      </ThemeProvider>
    </RouterProvider>
  )
}
