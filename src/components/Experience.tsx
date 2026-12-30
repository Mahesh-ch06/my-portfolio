import { ArrowRight, ArrowUpRight, Briefcase, ChevronDown, Code2, FileText, GraduationCap, Trophy, Users } from 'lucide-react'
import { club, education, internship } from '../content/profile'
import { achievements, practice } from '../content/record'
import { href } from '../lib/router'
import { ResumeLink } from './ResumeViewer'
import About from './About'

export default function Experience() {
  return (
    <section id="about" className="wrap journey" aria-labelledby="about-title">
      <span id="journey" aria-hidden="true" />
      <About />
      <div className="background-column">
        <section className="current" id="experience" aria-labelledby="experience-title">
          <h3 id="experience-title"><Briefcase aria-hidden="true" />Current experience</h3>
          <p className="role-name">{internship.title} <span>at {internship.organization}</span></p>
          <p className="role-time">{internship.period} · {internship.city}</p>
          <p>I use Python and LangGraph to route admissions questions to the right step in SRU Buddy. A student can check eligibility, get a fee estimate or request a call from a counsellor.</p>
          <a className="reading-link" id="experience-buddy" href={href('/work/sru-buddy') + '#validation'}>
            See how I tested it <ArrowRight size={17} aria-hidden="true" />
          </a>
        </section>
        <div className="record">
          <details id="awards" open>
            <summary><Trophy aria-hidden="true" />Selected achievements<ChevronDown aria-hidden="true" /></summary>
            <ul>
              {achievements.map(({id, year, name, result, detail}) => (
                <li id={id} key={id}>
                  <span className="record-date">{year}</span>
                  <div><strong>{name}</strong><p><b>{result}</b> · {detail}</p></div>
                </li>
              ))}
            </ul>
          </details>
        </div>
      </div>
      <div className="practice">
        <section id="skills" aria-labelledby="practice-title">
          <h3 id="practice-title"><Code2 aria-hidden="true" />Skills in practice</h3>
          <ul>
            {practice.map(({skill, project, route, anchor, note}) => (
              <li key={skill}>
                <a id={'skill-' + skill.toLowerCase()} href={href(route) + '#' + anchor}>
                  <strong>{skill}</strong>
                  <span><b>{project}</b>{note}</span>
                  <ArrowUpRight size={17} aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </section>
        <div className="record">
          <details id="club-role">
            <summary><Users aria-hidden="true" />Leadership<ChevronDown aria-hidden="true" /></summary>
            <div className="story-note">
              <strong>{club.title}, {club.organization}</strong>
              <p>{club.period} · I organised {club.events} workshops, hackathons and guest talks. I tracked registrations and check-ins separately to see how many students attended.</p>
              <a className="reading-link" id="club-story" href={href('/leadership')}>Try the check-in demo <ArrowRight size={17} aria-hidden="true" /></a>
            </div>
          </details>
          <details id="education">
            <summary><GraduationCap aria-hidden="true" />Education<ChevronDown aria-hidden="true" /></summary>
            <div className="story-note">
              <strong>{education.university} · {education.cgpa}/10 CGPA</strong>
              <p>{education.degree}</p>
              <p>Started in 2023 · Expected graduation in {education.graduation}</p>
            </div>
          </details>
          <ResumeLink className="btn btn-line"><FileText size={17} aria-hidden="true" /> View résumé</ResumeLink>
        </div>
      </div>
    </section>
  )
}
