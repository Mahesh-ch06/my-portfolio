import { ArrowRight, ArrowUpRight, ChevronDown, FileText, GraduationCap, Trophy, Users } from 'lucide-react'
import { club, education, internship } from '../content/profile'
import { achievements, practice } from '../content/record'
import { href } from '../lib/router'
import { ResumeLink } from './ResumeViewer'

export default function Experience() {
  return (
    <section id="about" className="wrap journey" aria-labelledby="about-title">
      <span id="journey" aria-hidden="true" />
      <header className="bio">
        <h2 id="about-title">About me<span>.</span></h2>
        <p className="sec-lede">
          I like working on the details that make software easier to use.
          In SRU Buddy, that means remembering an applicant’s marks.
          In CampusOS, it means showing a student only the classes they take.
        </p>
      </header>
      <section className="current" id="experience" aria-labelledby="experience-title">
        <h3 className="eyebrow" id="experience-title">Current experience</h3>
        <p className="role-name">{internship.title} <span>at {internship.organization}</span></p>
        <p className="role-time">{internship.period} · {internship.city}</p>
        <p>I built SRU Buddy’s retrieval and conversation workflows. When a student asks about a scholarship, the assistant can use the marks they shared during the eligibility check.</p>
        <a className="reading-link" id="experience-buddy" href={href('/work/sru-buddy') + '#validation'}>
          See how I tested it <ArrowRight size={17} aria-hidden="true" />
        </a>
      </section>
      <section className="practice" id="skills" aria-labelledby="practice-title">
        <h3 id="practice-title">Skills in practice</h3>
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
        <ResumeLink className="btn btn-line"><FileText size={17} aria-hidden="true" /> View résumé</ResumeLink>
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
        <details id="club-role">
          <summary><Users aria-hidden="true" />Leadership<ChevronDown aria-hidden="true" /></summary>
          <div className="story-note">
            <strong>{club.title}, {club.organization}</strong>
            <p>{club.period} · I led the technical, design and outreach teams and organised {club.events} events for a community of {club.students} students.</p>
            <a className="reading-link" id="club-story" href={href('/leadership')}>How we ran events <ArrowRight size={17} aria-hidden="true" /></a>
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
      </div>
    </section>
  )
}
