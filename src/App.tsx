import { useEffect } from 'react'
import { Analytics } from '@vercel/analytics/react'
import Brief from './components/Brief'
import { ScheduleProvider } from './contexts/Schedule'
import { ContactProvider } from './contexts/Contact'
import Header from './components/Header'
import Footer from './components/Footer'
import CommandPalette from './components/CommandPalette'
import ResumeViewer from './components/ResumeViewer'
import Home from './pages/Home'
import Leadership from './pages/Leadership'
import CaseStudyPage from './pages/CaseStudy'
import NotFound from './pages/NotFound'
import { ThemeProvider } from './contexts/ThemeContext'
import { ToastProvider } from './lib/toast'
import { ViewProvider } from './lib/view'
import { RouterProvider, matchRoute, useRouter } from './lib/router'
import { updateHead } from './lib/meta'
import { findWork } from './content/work'

function Page() {
  const { path } = useRouter()
  const route = matchRoute(path)

  useEffect(() => {
    updateHead(path)
  }, [path])

  if (route.name === 'home') return <Home />
  if (route.name === 'leadership') return <Leadership />
  if (route.name === 'work') {
    const study = findWork(route.slug)
    if (study) return <CaseStudyPage key={study.slug} study={study} />
  }
  return <NotFound />
}

export default function App({ path }: { path: string }) {
  useEffect(() => {
    document.documentElement.classList.add('interactive')
  }, [])

  return (
    <RouterProvider initialPath={path}>
      <ThemeProvider>
        <ViewProvider>
          <ToastProvider>
            <a className="skip-link" href="#main">
              Skip to content
            </a>
            <Header />
            <main id="main" tabIndex={-1}>
              <ContactProvider>
                <ScheduleProvider><Page /></ScheduleProvider>
              </ContactProvider>
              <Brief />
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
