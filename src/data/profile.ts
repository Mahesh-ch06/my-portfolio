// Featured work, roles, education, and skills follow the supplied final résumé.
export const profile = {
  name: 'Chitikeshi Mahesh',
  email: 'chitikeshimahesh6@gmail.com',
  github: 'https://github.com/Mahesh-ch06',
  linkedin: 'https://www.linkedin.com/in/mahesh-chitikeshi-b7a0982b9/',
  location: 'Nizamabad, Telangana',
  resume: import.meta.env.BASE_URL + 'Resume_Mahesh.pdf',
}

export const education = {
  degree: 'B.Tech in Computer Science and Engineering (AI & ML)',
  university: 'SR University, Warangal',
  graduation: 'May 2027',
  cgpa: '8.75/10',
}

export const roles = [
  {
    organization: 'Kakatiya Solutions',
    title: 'AI/ML Intern',
    date: 'July 2026 – Present',
    detail:
      'I develop SRU Buddy in Warangal. My work covers document retrieval, conversation context, eligibility checks, fee estimates, and counsellor callbacks.',
  },
  {
    organization: 'SR University AI & ML Club',
    title: 'President',
    date: '2025–2026',
    detail:
      'I led technical, design, and outreach teams supporting more than 1,500 students. Together we organized six or more workshops, hackathons, and guest talks.',
  },
]

export const projects = [
  {
    id: 'buddy',
    name: 'SRU Buddy',
    category: 'Applied AI',
    question: 'What will my first year cost?',
    problem:
      'A fee estimate depends on the course, board, marks, and concessions. Applicants need those details to carry across follow-up questions.',
    architecture: [
      'Official documents',
      'Vector retrieval',
      'LangGraph session',
      'Fee estimate',
    ],
    description:
      'An admissions assistant that answers questions using official SR University documents and estimates fees and scholarships.',
    contribution:
      'At Kakatiya Solutions, I developed the retrieval and conversation workflows with LangChain, LangGraph, and a vector database. The assistant keeps session context as an applicant moves from eligibility to scholarship estimates or requests a counsellor callback.',
    evidence:
      'Across four evaluation rounds of 1,000 simulated students each, I improved the pass rate of code-generated responses from 79.4% to 88.5%.',
    tags: ['LangGraph', 'LangChain', 'RAG'],
    demo: 'https://university-ai-companion.vercel.app',
    source: 'https://github.com/Nikhil18N/University-AI',
  },
  {
    id: 'campusos',
    name: 'CampusOS',
    category: 'Campus systems',
    question: 'When is my next class?',
    problem:
      'A university timetable describes many sections at once. A student needs the next class for their own section and electives.',
    description:
      'A campus application that brings section-specific schedules, updates, and a campus guide together.',
    contribution:
      'My CampusOS project connects a signed-in student’s profile to their section and elective choices. Its home screen offers shortcuts for the next class, tomorrow, and the full week.',
    evidence:
      'The implemented schedule flow applies elective selections before presenting upcoming classes. Students can also explore campus locations and revisit their assistant history.',
    architecture: [
      'Supabase sign-in',
      'Section & electives',
      'Timetable query',
      'Upcoming classes',
    ],
    tags: ['React', 'TanStack Query', 'Supabase', 'PWA'],
  },
  {
    id: 'club',
    name: 'AI/ML Club Platform',
    category: 'Community',
    question: 'Who signed up and who attended?',
    problem:
      'Organizers used spreadsheets to track participation. Students needed one place to register and find club announcements.',
    architecture: [
      'Event registration',
      'Express API',
      'PostgreSQL',
      'Role-based access',
    ],
    description:
      'An events platform for about 1,500 students to register for activities and follow club announcements.',
    contribution:
      'I built the registration, announcement, and activity-tracking flows using React, Next.js, Tailwind CSS, Node.js, and Express.',
    evidence:
      'A PostgreSQL workflow replaced manual spreadsheets. Supabase row-level security controls access to the records.',
    tags: ['Next.js', 'Express', 'Supabase'],
    notes:
      'https://github.com/Mahesh-ch06/Mahesh-ch06#sr-university-aiml-club-platform',
  },
  {
    id: 'unisyntx',
    name: 'UniSyntx',
    category: 'Mobile',
    question: 'Has someone found my backpack?',
    problem:
      'A found-item report and a lost-item report can describe the same object. Students need a way to match those records and manage a claim.',
    architecture: [
      'React Native report',
      'Firebase identity',
      'Express API',
      'MongoDB claim',
    ],
    description:
      'A mobile lost-and-found app that suggests possible matches and lets students manage claims.',
    contribution:
      'I developed the React Native app for reporting lost and found items and built the REST APIs with Node.js and Express.',
    evidence:
      'Firebase Authentication and role-based access control govern who can act on a claim. MongoDB stores user, item, and claim records.',
    tags: ['React Native', 'Firebase Auth', 'MongoDB'],
  },
]

export const moreWork = [
  {
    name: 'CampusCart',
    detail:
      'Food ordering and dispatch tracking for hostel students and vendors.',
    url: 'https://campuscart-murex.vercel.app/',
  },
  {
    name: 'CampusConnect',
    detail:
      'Student verification, guest access, and account management with React and Firebase.',
    url: 'https://github.com/Mahesh-ch06/CampusConnect',
  },
  {
    name: 'CodeVerse Studio',
    detail:
      'My freelance web studio for client websites, order intake, and payment integrations.',
    url: 'https://github.com/Mahesh-ch06/CodeVerse-Studio',
  },
  {
    name: 'SR-Agentic-AI',
    detail:
      'A local toolkit for retrieving document passages and analyzing spreadsheets with Ollama, ChromaDB, and FastAPI.',
  },
  {
    name: 'University AI Companion',
    detail:
      'A retrieval-based assistant for finding answers in university policies and course syllabi.',
    url: 'https://github.com/Mahesh-ch06/University-AI',
  },
  {
    name: 'DSA Resource Website',
    detail: 'A peer-learning site for studying data structures and algorithms.',
  },
  {
    name: 'Diary Web App',
    detail: 'A personal web app for writing and managing diary entries.',
  },
  {
    name: 'Code Auto Typer',
    detail:
      'A Python and PyAutoGUI utility for typing code at an adjustable speed.',
  },
]

export const skills = [
  ['Languages & markup', 'Java, Python, JavaScript, SQL, HTML, CSS'],
  [
    'Web & mobile',
    'React, Next.js, React Native, Tailwind CSS, Node.js, Express, REST APIs',
  ],
  [
    'Applied AI',
    'Agentic AI, LangChain, LangGraph, retrieval-augmented generation, LLM APIs, vector databases, scikit-learn, Pandas, NumPy',
  ],
  [
    'Data & tools',
    'PostgreSQL, MySQL, MongoDB, Supabase, Firebase, Git, GitHub, Postman, Azure',
  ],
  [
    'Foundations',
    'Data structures and algorithms, object-oriented programming, database management systems, operating systems, computer networks',
  ],
  [
    'Collaboration',
    'Technical leadership, problem solving, communication, team collaboration',
  ],
]
export const credentials = [['Microsoft', 'Azure AI Fundamentals (AI-900)']]
export const recognition = [
  [
    'BNP Paribas Innoversité 2026',
    'Finalist in the 24-hour hackathon in Bengaluru.',
  ],
  [
    'Anveshan 2024–25',
    'Zonal runner-up. Qualified for the international round.',
  ],
  [
    'AWS Generative AI Hackathon',
    'Won the SR University internal round in 2025.',
  ],
  ['LeetCode', 'Solved more than 100 data structures and algorithms problems.'],
]
