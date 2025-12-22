import React, { useMemo, useState } from 'react';
import { ArrowRight, Calendar, ExternalLink, Github, Layers3, Sparkles, Users } from 'lucide-react';

interface Project {
  id: number;
  title: string;
  subtitle?: string;
  description: string;
  longDescription: string;
  technologies: string[];
  features?: string[];
  image: string;
  githubUrl: string;
  liveUrl: string;
  category: string;
  featured?: boolean;
  status?: string;
  releaseDate?: string;
  demoStatus?: string;
  collaborationUrl?: string;
}

const projects: Project[] = [
  {
    id: 1,
    title: 'CodeVerse Studio',
    subtitle: 'Agency',
    description:
      'Freelance web studio building bespoke, conversion-focused sites with automated intake and payments.',
    longDescription:
      'Founded a remote-first studio serving early-stage startups and professionals. Built a dynamic order management flow in React + Node.js to capture requirements, route work, and trigger notifications. Integrated secure payments and email automation to cut onboarding time by 40% while keeping SEO and performance budgets tight.',
    technologies: ['React', 'Node.js', 'Payments', 'Email Automation', 'SEO'],
    features: [
      'Customizable order intake with automated requirement capture',
      'Secure payment gateway integration with status-aware flows',
      'Email notification service for clients and internal updates',
      'Scalable, SEO-optimized web builds for startups and professionals'
    ],
    image: 'CodeVerseStudio.png',
    githubUrl: 'https://github.com/Mahesh-ch06',
    liveUrl: 'https://code-verse-studio.vercel.app/',
    category: 'Agency',
    featured: true,
    status: 'Active',
    releaseDate: '2025',
    demoStatus: 'Live',
    collaborationUrl: 'https://mahesh06.me/form/'
  },
  {
    id: 2,
    title: 'AIML Club Platform',
    subtitle: 'Community Platform',
    description:
      'Digital HQ for SR University\'s AIML club - registrations, event logs, and resource drops managed from one place.',
    longDescription:
      'This platform keeps the AIML club transparent and responsive. Event ops, blog posts, and core team handoffs run through a React + Tailwind front-end backed by Firebase and Gemini-powered content helpers. It stays live with weekly content pushes from the core team.',
    technologies: ['React', 'Tailwind', 'Firebase', 'Gemini API', 'MongoDB'],
    features: [
      'Event calendar with registration state',
      'Core team org chart with role context',
      'Resource vault for decks and recordings',
      'Blog and highlights with CMS-like workflow'
    ],
    image: 'AimlClub.png',
    githubUrl: 'https://github.com/Mahesh-ch06',
    liveUrl: 'https://www.sruaiml.club/',
    category: 'Community',
    featured: true,
    status: 'Active',
    releaseDate: '2025',
    demoStatus: 'Live',
    collaborationUrl: 'https://mahesh06.me/form/'
  },
  {
    id: 3,
    title: 'CampusConnect',
    subtitle: 'Startup',
    description:
      'Campus operating system that routes food orders, Xerox requests, and campus ops through a single queue - zero manual follow-ups.',
    longDescription:
      'CampusConnect replaces paper queues with a live operating console for students and admins. It ships with Firebase auth, role-aware dashboards, telemetry-ready modules, and a roadmap for third-party service integrations. Targeting a 2026 rollout across SR University.',
    technologies: ['Firebase', 'React', 'Node.js', 'Role-Based Access'],
    features: [
      'Firebase authentication with device trust signals',
      'Role-based controls for student vs. admin workflows',
      'Modular architecture for adding campus services',
      'Live order board with SLA tracking'
    ],
    image: 'CampusConnect.png',
    githubUrl: 'https://github.com/Mahesh-ch06',
    liveUrl: 'https://lnkd.in/gGBRhk2d',
    category: 'Startup',
    featured: true,
    status: 'In Development',
    releaseDate: '2026',
    demoStatus: 'Coming soon',
    collaborationUrl: 'https://mahesh06.me/form/'
  }
];

const Projects = () => {
  const [activeProjectId, setActiveProjectId] = useState(projects[0].id);
  const activeProject = useMemo(
    () => projects.find(project => project.id === activeProjectId) ?? projects[0],
    [activeProjectId]
  );

  const categories = useMemo(
    () => ['All', ...new Set(projects.map(project => project.category))],
    []
  );
  const [activeCategory, setActiveCategory] = useState('All');

  const filteredProjects = useMemo(() => {
    if (activeCategory === 'All') {
      return projects;
    }
    return projects.filter(project => project.category === activeCategory);
  }, [activeCategory]);

  const stats = useMemo(
    () => [
      { label: 'Active Builds', value: projects.length },
      { label: 'Launches', value: projects.filter(p => p.demoStatus === 'Live').length },
      { label: 'In Pipeline', value: projects.filter(p => p.status === 'In Development').length }
    ],
    []
  );

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 py-16 sm:py-20 text-white" id="projects">
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(180deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:80px_80px]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-[radial-gradient(circle_at_30%_20%,rgba(56,189,248,0.15),transparent_45%),radial-gradient(circle_at_70%_10%,rgba(99,102,241,0.18),transparent_40%)]" />

      <div className="shell-grid relative space-y-10">
        <div className="surface-panel border-white/10 bg-white/5 p-5 sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-3 max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1 text-xs font-semibold uppercase tracking-[0.3em] text-blue-200">
                Mission Control
              </div>
              <h2 className="text-3xl sm:text-4xl font-bold text-white">Projects in active rotation</h2>
              <p className="text-white/70 text-base">
                Ship room for production builds—each release tracks telemetry, collaboration bandwidth, and a clear path to launch.
              </p>
            </div>
            <div className="grid w-full max-w-md grid-cols-1 sm:grid-cols-3 gap-3">
              {stats.map(stat => (
                <div key={stat.label} className="rounded-xl border border-white/10 bg-white/5 px-4 py-3">
                  <p className="text-[11px] uppercase tracking-[0.28em] text-white/50">{stat.label}</p>
                  <p className="text-2xl font-semibold text-white">{stat.value}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {categories.map(category => {
            const isActive = activeCategory === category;
            const filterClass = [
              'rounded-full px-4 py-1.5 text-sm font-semibold transition-all duration-200',
              isActive ? 'bg-white text-slate-950' : 'border border-white/15 bg-white/5 text-white/70 hover:border-white/30'
            ].join(' ');
            return (
              <button key={category} onClick={() => setActiveCategory(category)} className={filterClass}>
                {category}
              </button>
            );
          })}
          <div className="ml-auto inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-semibold text-white/70">
            <Layers3 className="h-4 w-4" />
            {filteredProjects.length} artefacts
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1.2fr_0.9fr]">
          <div className="surface-panel border-white/10 bg-gradient-to-b from-slate-900/80 via-slate-900 to-slate-950 p-5 sm:p-8 space-y-8">
            <div className="flex flex-wrap items-center gap-3 text-xs uppercase tracking-[0.25em] text-blue-200">
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-300/40 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold text-emerald-100">
                <Sparkles className="h-4 w-4" />
                {activeProject.demoStatus}
              </span>
              {activeProject.status ? (
                <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-semibold text-white/80">
                  {activeProject.status}
                </span>
              ) : null}
              {activeProject.releaseDate ? (
                <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-semibold text-white/80">
                  ETA {activeProject.releaseDate}
                </span>
              ) : null}
            </div>

            <div className="space-y-3">
              <h3 className="text-3xl font-semibold text-white">{activeProject.title}</h3>
              <p className="text-white/60 leading-relaxed">{activeProject.longDescription}</p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <div className="rounded-xl border border-white/10 bg-white/5 p-4 space-y-3">
                <p className="text-[11px] uppercase tracking-[0.28em] text-white/50">Capabilities shipped</p>
                <div className="grid gap-3">
                  {activeProject.features?.map(feature => (
                    <div key={feature} className="flex items-start gap-3 text-sm text-white/80">
                      <span className="mt-1 h-2 w-2 rounded-full bg-lime-300" />
                      <span>{feature}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-white/10 bg-white/5 p-4 space-y-3">
                <p className="text-[11px] uppercase tracking-[0.28em] text-white/50">Stack</p>
                <div className="flex flex-wrap gap-2">
                  {activeProject.technologies.map(tech => (
                    <span key={tech} className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold text-white/80">
                      {tech}
                    </span>
                  ))}
                </div>
                <div className="grid gap-3 sm:grid-cols-2 text-sm text-white/70">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    {activeProject.releaseDate ?? 'TBA'}
                  </div>
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    {activeProject.collaborationUrl ? 'Open to collab' : 'Closed'}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <a
                href={activeProject.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-white px-5 py-2 text-sm font-semibold text-slate-950 transition hover:bg-white/80"
              >
                Launch build
                <ExternalLink className="h-4 w-4" />
              </a>
              <a
                href={activeProject.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full border border-white/25 px-5 py-2 text-sm font-semibold text-white transition hover:border-white/40"
              >
                Review code
                <Github className="h-4 w-4" />
              </a>
              {activeProject.collaborationUrl ? (
                <a
                  href={activeProject.collaborationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full border border-white/20 px-5 py-2 text-sm font-semibold text-white/80 transition hover:text-white"
                >
                  Join build crew
                  <ArrowRight className="h-4 w-4" />
                </a>
              ) : null}
            </div>
          </div>

          <aside className="surface-panel border-white/10 bg-white/5 p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="text-[11px] uppercase tracking-[0.3em] text-white/50">Ship queue</p>
                <p className="text-sm text-white/70">Tap to switch dossiers</p>
              </div>
              <div className="rounded-full border border-emerald-300/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold text-emerald-100">
                Live
              </div>
            </div>

            <div className="grid gap-3">
              {filteredProjects.map(project => {
                const isActive = project.id === activeProjectId;
                return (
                  <button
                    key={project.id}
                    className={[
                      'w-full rounded-xl border px-4 py-3 text-left transition-all duration-200',
                      isActive
                        ? 'border-white/20 bg-white/10 shadow-[0_20px_60px_rgba(0,0,0,0.35)]'
                        : 'border-white/10 bg-white/5 hover:border-white/20 hover:-translate-y-0.5'
                    ].join(' ')}
                    onClick={() => setActiveProjectId(project.id)}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-[11px] uppercase tracking-[0.2em] text-white/60">{project.category}</div>
                      {project.status ? (
                        <span className="text-[11px] font-semibold text-white/70">{project.status}</span>
                      ) : null}
                    </div>
                    <p className="mt-1 text-lg font-semibold text-white">{project.title}</p>
                    <p className="text-sm text-white/60 line-clamp-2">{project.description}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {project.technologies.slice(0, 3).map(tech => (
                        <span key={tech} className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-white/70">
                          {tech}
                        </span>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
};

export default Projects;
