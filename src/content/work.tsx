import { internship } from './profile'
import type { ReactNode } from 'react'
import { Decision } from '../components/Decision'
import buddyScreen from '../assets/sru-buddy.webp'

// Keep personal contributions separate from the example interactions and test data.

export type FigureKind = 'trace' | 'campus' | 'club' | 'match'

export interface CaseSection {
  id: string
  title: string
  /** Only shown in the Engineer view. */
  engineer?: boolean
  body: ReactNode
}

export interface CaseStudy {
  slug: string
  name: string
  kicker: string
  summary: string
  oneLiner: string
  /** Meta description: under 160 characters. */
  description: string
  role: string
  period?: string
  status?: string
  stack: string[]
  links: { label: string; href: string }[]
  figure: FigureKind
  image?: {
    src: string
    width: number
    height: number
    alt: string
    caption: string
  }
  tldr: { label: string; text: ReactNode }[]
  architecture: string[]
  sections: CaseSection[]
  flagship?: boolean
}

const workflowTests = 'https://github.com/Mahesh-ch06/University-AI/blob/main/backend/tests/test_scholarship_counselling_workflow.py'

export const work: CaseStudy[] = [
  {
    slug: 'sru-buddy',
    summary: 'I built retrieval and conversation workflows for SR University’s admissions assistant. I tested them in four rounds of 1,000 simulated students each.',
    name: 'SRU Buddy',
    kicker: 'Applied AI · Internship',
    oneLiner: 'An AI assistant that answers admissions questions on SR University’s website.',
    description:
      'How Chitikeshi Mahesh developed SRU Buddy, an agentic AI admissions assistant built with LangGraph and RAG, on SR University’s official website.',
    role: 'AI/ML Intern, Kakatiya Solutions',
    period: internship.period,
    status: 'Live',
    stack: ['Python', 'LangGraph', 'LangChain', 'RAG', 'Vector database', 'LLM APIs'],
    links: [
      { label: 'Official SRU site', href: 'https://sru.edu.in/sru-buddy-widget/' },
      { label: 'Live demo', href: 'https://university-ai-companion.vercel.app' },
      { label: 'View tests', href: workflowTests },
    ],
    figure: 'trace',
    image: {
      src: buddyScreen,
      width: 398,
      height: 685,
      alt: 'The SRU Buddy chat window on SR University’s website: a welcome message, then quick-start buttons for scholarships, programmes, placements and careers, special consideration, why choose SRU, and the campus.',
      caption: 'SRU Buddy on SR University’s website: the welcome message and quick-start options.',
    },
    flagship: true,
    tldr: [
      {
        label: 'Problem',
        text: 'Applicants ask about eligibility, fees and scholarships. The right answer depends on their own details and on official university policy.',
      },
      {
        label: 'What I built',
        text: 'The retrieval and agent workflows: answers grounded in official documents, eligibility checks, fee and scholarship estimates, session memory and counsellor callbacks.',
      },
      {
        label: 'How I validated it',
        text: (
          <>
            Four evaluation rounds of 1,000 simulated students each, improving
            the assistant between rounds.
          </>
        ),
      },
    ],
    architecture: [
      'Applicant message',
      'LangGraph agent',
      'Session state',
      'Vector retrieval',
      'Eligibility · Estimate · Callback',
      'Grounded answer',
    ],
    sections: [
      {
        id: 'context',
        title: 'Context',
        body: (
          <>
            <p>
              Prospective students come to SR University with the same few
              questions. Which programmes am I eligible for? What will my first
              year cost? Which scholarships apply to me? The answers are spread
              across official documents, and they change with each
              applicant’s course, board, marks and concessions.
            </p>
          </>
        ),
      },
      {
        id: 'problem',
        title: 'The problem',
        body: (
          <>
            <p>
              A general-purpose chatbot fails this job in two ways. It can
              answer from the model’s general knowledge instead of the
              university’s documents. It also forgets what the applicant said
              two messages ago.
            </p>
            <p>
              A fee estimate is only useful if it uses the applicant’s actual
              course, board, marks and concessions, and keeps using them as the
              conversation moves from eligibility to scholarships.
            </p>
          </>
        ),
      },
      {
        id: 'role',
        title: 'My role',
        body: (
          <>
            <p>
              As an AI/ML intern at Kakatiya Solutions, I developed SRU Buddy’s
              retrieval and conversation workflows with LangChain, LangGraph
              and a vector database. I implemented:
            </p>
            <ul className="ticks">
              <li>Conversational admissions guidance grounded in official documents</li>
              <li>Eligibility checks</li>
              <li>Scholarship and fee estimation</li>
              <li>Session context that carries applicant details across follow-up questions</li>
              <li>Counsellor callback requests from inside the conversation</li>
            </ul>
          </>
        ),
      },
      {
        id: 'how',
        title: 'How it works',
        body: (
          <>
            <p>
              Every message enters a LangGraph workflow. The graph keeps the
              applicant’s details in session state, retrieves passages from
              official university documents through vector search, and routes
              to the step the question needs (an eligibility check, a fee and
              scholarship estimate, or a counsellor callback) before composing
              the answer.
            </p>
          </>
        ),
      },
      {
        id: 'decisions',
        title: 'Key decisions',
        engineer: true,
        body: (
          <div className="decisions">
            <Decision
              title="Ground every answer in official documents"
              choice="Retrieval-augmented generation over the university’s own documents, backed by a vector database."
              why="Admissions facts are specific to one institution and change between intakes. An answer has to come from the source, not the model’s memory."
            />
            <Decision
              title="Keep applicant details in session state"
              choice="Course, board, marks and concessions persist across the conversation."
              why="Eligibility and fee answers depend on them. Asking again on every follow-up breaks the conversation and invites inconsistent answers."
            />
            <Decision
              title="Model the conversation as a graph of steps"
              choice="LangGraph nodes for retrieval, eligibility, estimation and callbacks."
              why="Each workflow has its own inputs and failure modes. Explicit steps can be tested, debugged and improved one at a time."
            />
            <Decision
              title="Keep a human one step away"
              choice="A counsellor callback request inside the chat."
              why="Some applicants need a person. The handoff should not require leaving the conversation."
            />
          </div>
        ),
      },
      {
        id: 'validation',
        title: 'Testing & validation',
        body: (
          <>
            <p>
              I tested one small detail closely. If a student shares their marks
              while checking eligibility, does the assistant ask for the same marks
              again when they ask about scholarships? The{' '}
              <a href={workflowTests}
                target="_blank" rel="noopener">scholarship workflow tests</a>{' '}
              show how previously supplied details are reused.
            </p>
            <p>
              Across four rounds of 1,000 simulated students each, I checked typed
              questions and suggested replies. I used the failures to improve the workflow between rounds.
            </p>
          </>
        ),
      },
      {
        id: 'outcome',
        title: 'Outcome',
        body: (
          <>
            <p>
              SRU Buddy is published on{' '}
              <a href="https://sru.edu.in/sru-buddy-widget/" target="_blank" rel="noopener">
                SR University’s official website
              </a>
              , and a{' '}
              <a href="https://university-ai-companion.vercel.app" target="_blank" rel="noopener">
                public demo
              </a>{' '}
              is available.
            </p>
          </>
        ),
      },
    ],
  },
  {
    slug: 'campusos',
    summary: 'I built a timetable that uses a student’s section and electives to show their next class, tomorrow’s schedule and the week ahead.',
    name: 'CampusOS',
    kicker: 'Campus systems · Personal project',
    oneLiner: 'Shows a student their own classes from the university timetable.',
    description:
      'CampusOS turns a university-wide timetable into one student’s schedule, using their section and electives. Built with React, TanStack Query and Supabase.',
    role: 'Developer',
    stack: ['React', 'TanStack Query', 'Supabase', 'PWA'],
    links: [],
    figure: 'campus',
    flagship: true,
    tldr: [
      {
        label: 'Problem',
        text: 'A university timetable describes every section at once. A student only needs their own classes.',
      },
      {
        label: 'What I built',
        text: 'A campus app that connects a signed-in student’s profile to their section and electives, then shows the next class, tomorrow and the full week.',
      },
      {
        label: 'Also inside',
        text: 'A campus locations guide and a history of the student’s assistant conversations.',
      },
    ],
    architecture: [
      'Supabase sign-in',
      'Section & electives',
      'Timetable query',
      'Apply electives',
      'Upcoming classes',
    ],
    sections: [
      {
        id: 'problem',
        title: 'The problem',
        body: (
          <p>
            A university timetable is written for the whole university: every
            section, every elective, every room. To answer “When is my next
            class?”, a student has to find their section, cross-reference
            their electives, and work out what comes next.
          </p>
        ),
      },
      {
        id: 'built',
        title: 'What I built',
        body: (
          <>
            <p>
              CampusOS connects a signed-in student’s profile to their section
              and elective choices. The home screen offers three shortcuts:
              the next class, tomorrow, and the full week.
            </p>
            <p>
              Students can also explore campus locations and revisit their
              assistant history.
            </p>
          </>
        ),
      },
      {
        id: 'how',
        title: 'How it works',
        body: (
          <p>
            The schedule flow reads the student’s section and electives from
            their profile, queries the timetable, and applies the elective
            selections <em>before</em> presenting upcoming classes.
          </p>
        ),
      },
      {
        id: 'decisions',
        title: 'Engineering notes',
        engineer: true,
        body: (
          <div className="decisions">
            <Decision
              title="Resolve electives before ranking classes"
              choice="Elective selections are applied to the timetable before upcoming classes are computed."
              why="Otherwise “next class” can surface a class the student doesn’t take."
            />
            <Decision
              title="Stack"
              choice="React for the interface, TanStack Query to fetch and cache timetable data, Supabase for sign-in and data, and a PWA shell so it installs to the home screen."
              why="A schedule is checked many times a day, so data has to come back quickly and the app has to be one tap away."
            />
          </div>
        ),
      },
    ],
  },
  {
    slug: 'club-platform',
    summary: 'I led the AI & ML Club and built the site we used to register students for events and track attendance. The club had 1,500+ students.',
    name: 'AI & ML Club Platform',
    kicker: 'Community · Full stack',
    oneLiner: 'Event registration and activity tracking for a 1,500-student club.',
    description:
      'How I built the event registration, announcement and attendance tools for the SR University AI & ML Club while serving as president.',
    role: 'Developer · Club President 2025–26',
    stack: ['React', 'Tailwind CSS', 'Node.js', 'Express'],
    links: [
      { label: 'Club website', href: 'https://www.sruaiml.club/' },
      {
        label: 'Project notes',
        href: 'https://github.com/Mahesh-ch06/Mahesh-ch06#sr-university-aiml-club-platform',
      },
    ],
    figure: 'club',
    tldr: [
      {
        label: 'Problem',
        text: 'Organisers tracked registrations and participation in spreadsheets.',
      },
      {
        label: 'What I built',
        text: (
          <>
            The club website for event registration, announcements and
            activity tracking, serving about 1,500 students.
          </>
        ),
      },
      {
        label: 'Result',
        text: 'Organisers could check sign-ups and attendance in one place instead of passing spreadsheets between teams.',
      },
    ],
    architecture: [
      'Registration form',
      'React site',
      'Express API',
      'Event records',
      'Activity tracking',
    ],
    sections: [
      {
        id: 'problem',
        title: 'The problem',
        body: (
          <p>
            As the club grew, organisers tracked who registered and who
            attended in spreadsheets. Students needed one place to register
            and to follow announcements.
          </p>
        ),
      },
      {
        id: 'built',
        title: 'What I built',
        body: (
          <p>
            I built the registration, announcement and activity-tracking flows
            using React, Tailwind CSS, Node.js and Express.
          </p>
        ),
      },
      {
        id: 'decisions',
        title: 'Engineering notes',
        engineer: true,
        body: (
          <div className="decisions">
            <Decision
              title="Keep registration and attendance distinct"
              choice="The event workflow tracks both sign-ups and participation."
              why="A student can register and miss a session. Organisers need both counts to understand who actually attended."
            />
          </div>
        ),
      },
      {
        id: 'leadership',
        title: 'Built while leading the club',
        body: (
          <p>
            I built the platform as the club’s president, while leading its
            technical, design and outreach teams through 6+ workshops,
            hackathons and guest talks.
          </p>
        ),
      },
    ],
  },
  {
    slug: 'unisyntx',
    summary: 'I built a mobile app and REST APIs that pair lost and found reports, suggest matches and limit who can act on a claim.',
    name: 'UniSyntx',
    kicker: 'Mobile · Full stack',
    oneLiner: 'A lost-and-found app that matches reports and manages claims.',
    description:
      'UniSyntx is a React Native lost-and-found app with match suggestions, claims, Firebase Authentication, role-based access and an Express + MongoDB API.',
    role: 'Developer',
    stack: ['React Native', 'Node.js', 'Express', 'MongoDB', 'Firebase Auth'],
    links: [],
    figure: 'match',
    tldr: [
      {
        label: 'Problem',
        text: 'A lost report and a found report can describe the same item, but nothing connects them.',
      },
      {
        label: 'What I built',
        text: 'A React Native app to report items, see potential matches and manage claims, on REST APIs built with Node.js and Express.',
      },
      {
        label: 'Security',
        text: 'Firebase Authentication and role-based access control decide who can act on a claim.',
      },
    ],
    architecture: [
      'React Native report',
      'Firebase identity',
      'Express API',
      'Match suggestions',
      'MongoDB claim',
    ],
    sections: [
      {
        id: 'problem',
        title: 'The problem',
        body: (
          <p>
            On a campus, a found-item report and a lost-item report often
            describe the same object in different words, posted by different
            people at different times. Students need a way to match those
            records and to manage a claim safely.
          </p>
        ),
      },
      {
        id: 'built',
        title: 'What I built',
        body: (
          <p>
            I developed the React Native app for reporting lost and found
            items, which suggests potential matches and manages item claims.
            I built the REST APIs with Node.js and Express.
          </p>
        ),
      },
      {
        id: 'decisions',
        title: 'Engineering notes',
        engineer: true,
        body: (
          <div className="decisions">
            <Decision
              title="Gate claims with identity and roles"
              choice="Firebase Authentication for identity, plus role-based access control on claim actions."
              why="A claim hands an item to someone, so only the right people should be able to act on it."
            />
            <Decision
              title="Model users, items and claims separately"
              choice="Separate MongoDB records for users, items and claims."
              why="A claim links a person to an item and has its own lifecycle. Keeping it separate keeps the history clear."
            />
          </div>
        ),
      },
    ],
  },
]

export const alsoBuilt = [
  {
    name: 'SR-Agentic-AI',
    detail:
      'A local toolkit for retrieving document passages and analysing spreadsheets with Ollama, ChromaDB and FastAPI.',
    tags: ['Ollama', 'ChromaDB', 'FastAPI'],
  },
  {
    name: 'University AI Companion',
    detail:
      'A retrieval-based assistant for finding answers in university policies and course syllabi.',
    tags: ['RAG'],
    href: 'https://github.com/Mahesh-ch06/University-AI',
  },
  {
    name: 'CampusCart',
    detail: 'Food ordering and dispatch tracking for hostel students and vendors.',
    tags: ['Web app'],
    href: 'https://campuscart-murex.vercel.app/',
  },
  {
    name: 'CampusConnect',
    detail:
      'Student verification, guest access and account management with React and Firebase.',
    tags: ['React', 'Firebase'],
    href: 'https://github.com/Mahesh-ch06/CampusConnect',
  },
]

export function findWork(slug: string) {
  return work.find((w) => w.slug === slug)
}
