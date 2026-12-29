import { ArrowUpRight } from 'lucide-react'
import { club, education, internship, profile } from '../content/profile'
import { achievements, credential } from '../content/record'
import { work } from '../content/work'

export default function ResumeText() {
  return (
    <article className="reader">
      <header><h3>{profile.name}</h3><p>{profile.headline}</p></header>
      <section>
        <h4>Experience</h4>
        <strong>{internship.title} · {internship.organization}</strong>
        <p>{internship.period}</p>
        <p>I built retrieval and session memory for SRU Buddy, so applicants can ask follow-up questions without repeating their marks. I tested it in four rounds of 1,000 simulated applicants each.</p>
        <a className="reading-link" href={work[0].links[0].href} target="_blank" rel="noopener">SRU Buddy at SR University <ArrowUpRight size={16} aria-hidden="true"/></a>
      </section>
      <section>
        <h4>Projects</h4>
        {work.slice(1).map(project => <div key={project.slug}>
          <strong>{project.name}</strong>
          <p>{project.summary}</p>
          <p className="reader-stack">{project.stack.join(' · ')}</p>
        </div>)}
      </section>
      <section id="reader-skills" tabIndex={-1}>
        <h4>Skills</h4>
        <p><strong>Languages</strong> · Java, Python, JavaScript, SQL</p>
        <p><strong>Software</strong> · React, React Native, Node.js, Express, REST APIs, PostgreSQL, Supabase</p>
        <p><strong>AI &amp; ML</strong> · LangGraph, LangChain, RAG, vector databases, scikit-learn, Pandas, NumPy</p>
      </section>
      <section>
        <h4>Education</h4>
        <strong>{education.university} · {education.cgpa}/10 CGPA</strong>
        <p>{education.degree} · Expected {education.graduation}</p>
      </section>
      <section id="reader-credentials" tabIndex={-1}>
        <h4>Credentials</h4>
        <strong>{credential}</strong>
        <p>100+ data structures and algorithms problems solved on LeetCode.</p>
      </section>
      <section>
        <h4>Leadership &amp; achievements</h4>
        <p>{club.title}, {club.organization} · {club.period}. Led three teams and organised {club.events} events for a community of {club.students}.</p>
        {achievements.map(a => <p key={a.id}>{a.name} · {a.result} · {a.detail}</p>)}
      </section>
      <section>
        <h4>Contact</h4>
        <a className="reading-link" href={'mailto:' + profile.email}>{profile.email}</a>
        <a className="reading-link" href={profile.phoneHref}>{profile.phone}</a>
      </section>
    </article>
  )
}
