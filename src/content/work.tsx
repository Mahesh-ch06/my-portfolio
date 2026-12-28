import { internship } from './profile'
import type { ReactNode } from 'react'
import { Decision } from '../components/Decision'
import buddyScreen from '../assets/sru-buddy.webp'

// Keep personal contributions separate from the example interactions and test data.

export type FigureKind = 'trace' | 'campus' | 'match'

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

const uniSync = 'https://github.com/Mahesh-ch06/UniSync'
const matchingCode = uniSync + '/blob/155ac89e1ab64fdfd2f1ea6bdcd89fd77ba9d917/backend/src/index.js#L951-L992'
const workflowTests = 'https://github.com/Mahesh-ch06/University-AI/blob/main/backend/tests/test_scholarship_counselling_workflow.py#L37-L45'

export const work: CaseStudy[] = [
  {
    slug: 'sru-buddy',
    summary: 'I built the workflows that let applicants check eligibility, ask about scholarships and reuse the marks they’ve already shared. I tested SRU Buddy in four rounds of 1,000 simulated students each.',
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
    slug: 'unisync',
    name: 'UniSync',
    kicker: 'Mobile · Full stack',
    summary: 'I built a campus lost-and-found app that uses a photo, description and location to suggest a match. The finder reviews the claim before pickup.',
    oneLiner: 'A lost-and-found app that helps students identify their belongings and arrange a pickup.',
    description: 'See how UniSync combines Gemini photo classification with text and location clues, then sends a claim to the finder for review.',
    role: 'Developer',
    stack: ['React Native', 'Expo', 'Node.js', 'Express', 'Clerk', 'Supabase', 'Gemini'],
    links: [
      { label: 'GitHub', href: uniSync },
      { label: 'Matching code', href: matchingCode },
    ],
    figure: 'match',
    tldr: [
      { label: 'Problem', text: 'Two blue backpacks can look similar. A missing item description alone can point to the wrong bag.' },
      { label: 'What I built', text: 'A mobile reporting flow, photo classification, ranked suggestions and a claim inbox for finders.' },
      { label: 'Handoff', text: 'The finder reviews the evidence and can approve or decline a request. The app tracks pickup separately.' },
    ],
    architecture: ['Expo app', 'Clerk sign-in', 'Express API', 'Gemini classification', 'Match scoring', 'Supabase claim records'],
    sections: [
      {
        id: 'problem',
        title: 'Two blue bags',
        body: (
          <p>
            Imagine losing a blue backpack in the library. Someone posts a “navy school bag”
            from the library and someone else posts a “blue backpack” from the gym.
            The wording alone favours the second bag. Location and the type of item
            give the app more to work with.
          </p>
        ),
      },
      {
        id: 'built',
        title: 'From a photo to a pickup',
        body: (
          <>
            <p>
              I built the mobile app with React Native and Expo. Students can post a found
              item or submit a photo and clues about something they lost. The Express backend
              can use Gemini to identify an item category and label, then ranks possible matches.
            </p>
            <p>
              The finder receives a claim to review. Students can message each other about the
              item, and pickup is recorded separately from approval. Clerk handles sign-in
              and Supabase stores the item, claim and pickup records.
            </p>
          </>
        ),
      },
      {
        id: 'decisions',
        title: 'How matching works',
        engineer: true,
        body: (
          <>
            <div className="decisions">
              <Decision
                title="Score several clues"
                choice="Combine the detected category and label with title overlap, location, recency and whether the post has an image."
                why="Different people can describe one item in different words. The scoring function gives each clue a weight that can be inspected."
              />
              <Decision
                title="Allow no match"
                choice="The automatic request flow stops if the best score is below 45 out of 100."
                why="A score ranks candidates. It cannot prove ownership, so even a strong match still goes through finder review."
              />
            </div>
            <p><a href={matchingCode} target="_blank" rel="noopener">Read the scoring function</a></p>
          </>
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
