import { useEffect, useRef, useState } from 'react'
import { Analytics } from '@vercel/analytics/react'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Download,
  Github,
  Linkedin,
  Mail,
  Menu,
  Moon,
  Plus,
  Sun,
  X,
} from 'lucide-react'
import IntroAnimation from './components/IntroAnimation'
import BuddyFeature from './components/BuddyFeature'
import Projects from './components/Projects'
import Contact from './components/Contact'
import Chatbot from './components/Chatbot'
import { ThemeProvider, useTheme } from './contexts/ThemeContext'
import {
  credentials,
  education,
  profile,
  recognition,
  roles,
  skills,
} from './data/profile'

const navigation = [
  ['Case studies', 'projects'],
  ['About', 'about'],
  ['Experience', 'experience'],
  ['Contact', 'contact'],
]
function Header() {
  const { isDark, toggleTheme } = useTheme()
  const [menu, setMenu] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!menu) return
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setMenu(false)
        menuButton.current?.focus()
      }
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [menu])
  return (
    <header>
      <div className="container topbar">
        <a className="brand" href="#home" aria-label="Chitikeshi Mahesh, home">
          <span className="brandmark" aria-hidden="true">
            m<span>.</span>
          </span>
          Chitikeshi Mahesh
        </a>
        <nav
          id="main-nav"
          aria-label="Main navigation"
          className={menu ? 'open' : ''}
        >
          {navigation.map(([label, id]) => (
            <a key={id} href={'#' + id} onClick={() => setMenu(false)}>
              {label}
            </a>
          ))}
        </nav>
        <div className="header-actions">
          <button
            className="icon theme"
            onClick={toggleTheme}
            aria-label={
              isDark ? 'Switch to light theme' : 'Switch to dark theme'
            }
          >
            {isDark ? <Sun size={17} /> : <Moon size={17} />}
          </button>
          <a
            className="resume-nav"
            href={profile.resume}
            target="_blank"
            rel="noreferrer"
          >
            Résumé <ArrowUpRight size={14} />
          </a>
          <button
            ref={menuButton}
            className="icon menu-btn"
            aria-label={menu ? 'Close navigation' : 'Open navigation'}
            aria-expanded={menu}
            aria-controls="main-nav"
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  )
}
function Background() {
  return (
    <>
      <section id="about" className="section about">
        <div>
          <p className="kicker">
            <span className="dash" /> About me
          </p>
          <h2>
            Education & skills<span>.</span>
          </h2>
        </div>
        <div className="background-copy">
          <p className="intro-copy">
            I study computer science at SR University, specializing in
            artificial intelligence and machine learning.
          </p>
          <p>
            My work spans the model and the application around it. On SRU Buddy,
            that means retrieving the right university policy, keeping track of
            an applicant’s details, and testing the answer they receive.
          </p>
          <div className="education">
            <strong>{education.degree}</strong>
            <span>
              {education.university} · Expected {education.graduation}
            </span>
            <span>CGPA · {education.cgpa}</span>
          </div>
          <div id="skills" className="fact-list">
            <h3>Technical skills</h3>
            {skills.map(([title, content]) => (
              <div key={title}>
                <strong>{title}</strong>
                <p>{content}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section id="experience" className="section experience">
        <div>
          <p className="kicker">
            <span className="dash" /> Background
          </p>
          <h2>
            Experience<span>.</span>
          </h2>
          <a
            className="text-link"
            href={profile.resume}
            download="Chitikeshi-Mahesh-Resume.pdf"
          >
            <Download size={16} /> Download résumé
          </a>
        </div>
        <div>
          {roles.map((role) => (
            <article className="role" key={role.organization}>
              <p className="kicker">{role.date}</p>
              <h3>
                {role.title} · {role.organization}
              </h3>
              <p>{role.detail}</p>
            </article>
          ))}
          {[
            {
              id: 'certifications',
              title: 'Certifications',
              rows: credentials,
            },
            {
              id: 'achievements',
              title: 'Awards & hackathons',
              rows: recognition,
            },
          ].map((g) => (
            <details className="archive" id={g.id} key={g.id}>
              <summary>
                {g.title}
                <Plus size={18} />
              </summary>
              {g.rows.map(([issuer, award]) => (
                <div className="archive-row" key={issuer}>
                  <strong>{issuer}</strong>
                  <p>{award}</p>
                </div>
              ))}
            </details>
          ))}
        </div>
      </section>
    </>
  )
}
export default function App() {
  return (
    <ThemeProvider>
      <IntroAnimation />
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Header />
      <main id="main" className="container">
        <section className="hero" id="home">
          <div className="hero-copy">
            <p className="kicker hero-label">
              <span className="dash" /> AI/ML intern at Kakatiya Solutions
            </p>
            <h1>
              I build AI for
              <br />
              <em>student life.</em>
            </h1>
            <p className="lede">
              I’m <strong>Chitikeshi Mahesh</strong>, a computer science student
              at SR University. I use Python, LangGraph, and retrieval-augmented
              generation to help applicants understand what their first year
              will cost.
            </p>
            <div className="actions">
              <a className="btn primary" href="#projects">
                Explore case studies <ArrowDown size={16} />
              </a>
              <a
                className="btn outline"
                href={profile.resume}
                download="Chitikeshi-Mahesh-Resume.pdf"
              >
                <Download size={16} /> Download résumé
              </a>
            </div>
            <div className="quick-links">
              <a href={'mailto:' + profile.email}>
                <Mail />
                Email me
              </a>
              <a href={profile.github}>
                <Github />
                GitHub
              </a>
              <a href={profile.linkedin}>
                <Linkedin />
                LinkedIn
              </a>
            </div>
          </div>
          <BuddyFeature />
        </section>
        <dl className="proof-strip">
          <div>
            <dt>Education</dt>
            <dd>
              SR University <i>’27</i>
            </dd>
          </div>
          <div>
            <dt>Club leadership</dt>
            <dd>
              1,500+ <i>students</i>
            </dd>
          </div>
          <div>
            <dt>BNP Paribas Innoversité</dt>
            <dd>
              2026 <i>finalist</i>
            </dd>
          </div>
        </dl>
        <Projects />
        <Background />
        <Contact />
      </main>
      <footer>
        <div className="container footer">
          <span>© {new Date().getFullYear()} Chitikeshi Mahesh</span>
          <Chatbot />
          <a href="#home" className="text-link">
            Back to top <ArrowUp size={15} />
          </a>
        </div>
      </footer>
      {import.meta.env.VITE_VERCEL_ANALYTICS && <Analytics />}
    </ThemeProvider>
  )
}
