import React from 'react';
import { Activity, ArrowUpRight, Briefcase, Calendar, CheckCircle } from 'lucide-react';
// @ts-ignore
import maheshInfo from '../data/portfolioData';

interface ExperienceItem {
  title: string;
  organization: string;
  duration: string;
  description: string;
  achievements: string[];
}

const Experience: React.FC = () => {
  const experiences: ExperienceItem[] = maheshInfo.experience || [];
  const years = maheshInfo.profile?.yearsOfExperience ?? experiences.length;
  const totalProjects = maheshInfo.projects?.length ?? 0;

  return (
    <section
      id="experience"
      className="relative overflow-hidden bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 py-20 text-white"
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(79,70,229,0.12),transparent_35%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(180deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:80px_80px]" />

      <div className="shell-grid relative space-y-12">
        <div className="flex flex-col gap-4 text-center">
          <div className="mx-auto w-fit rounded-full border border-white/10 bg-white/5 px-4 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-blue-200">
            Mission History
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white">
            Experience Ops Deck
          </h2>
          <p className="mx-auto max-w-3xl text-base sm:text-lg text-slate-200/80">
            Roles, releases, and the measurable impacts that moved products forward. Built to scan fast and get straight to outcomes.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1.4fr,1fr]">
          <div className="grid gap-4">
            {experiences.map((exp, index) => (
              <article
                key={exp.title + index}
                className="surface-panel relative overflow-hidden border-white/10 bg-white/5 p-6 transition-all duration-300 hover:-translate-y-1 hover:border-blue-300/50 hover:shadow-[0_30px_90px_rgba(59,130,246,0.25)]"
              >
                <div className="absolute inset-0 opacity-[0.08]">
                  <div className="absolute right-0 top-0 h-24 w-24 rounded-full bg-gradient-to-br from-blue-400 to-indigo-600 blur-3xl" />
                </div>

                <div className="relative flex items-start justify-between gap-4">
                  <div className="space-y-2">
                    <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-semibold text-blue-100">
                      <Briefcase className="h-4 w-4" />
                      <span>{exp.organization}</span>
                    </div>
                    <h3 className="text-xl font-semibold text-white">{exp.title}</h3>
                    <p className="text-sm text-slate-200/70">{exp.description}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-slate-100">
                    <Calendar className="h-4 w-4" />
                    <span>{exp.duration}</span>
                  </div>
                </div>

                {exp.achievements?.length ? (
                  <div className="relative mt-4 grid gap-2">
                    {exp.achievements.map((achievement, achievementIndex) => (
                      <div
                        key={achievementIndex}
                        className="flex items-start gap-3 rounded-lg border border-white/5 bg-white/5 px-3 py-2 text-sm text-slate-100"
                      >
                        <CheckCircle className="mt-0.5 h-4 w-4 text-emerald-300" />
                        <span>{achievement}</span>
                      </div>
                    ))}
                  </div>
                ) : null}

                <div className="mt-4 flex items-center justify-between border-t border-white/5 pt-4 text-xs text-slate-200/70">
                  <div className="inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-500/10 px-3 py-1 text-blue-100">
                    <Activity className="h-4 w-4" />
                    <span>Impact logged</span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-slate-200/70">
                    Read more
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </div>
              </article>
            ))}
          </div>

          <aside className="surface-panel border-white/10 bg-gradient-to-b from-slate-900/80 via-slate-900 to-slate-950 p-6 sm:p-8">
            <div className="flex items-center justify-between border-b border-white/5 pb-4">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-blue-200">Command Summary</p>
                <h3 className="text-2xl font-semibold text-white">Ops Metrics</h3>
              </div>
              <div className="rounded-full border border-blue-400/30 bg-blue-500/10 px-3 py-1 text-xs font-semibold text-blue-100">
                Realtime
              </div>
            </div>

            <div className="mt-6 grid gap-3">
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-3">
                <div className="text-sm text-slate-200">Years shipping</div>
                <div className="text-2xl font-semibold text-white">{years}+</div>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-3">
                <div className="text-sm text-slate-200">Leadership roles</div>
                <div className="text-2xl font-semibold text-white">{experiences.length}</div>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-3">
                <div className="text-sm text-slate-200">Projects deployed</div>
                <div className="text-2xl font-semibold text-white">{totalProjects}</div>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-3">
                <div className="text-sm text-slate-200">Latest mission</div>
                <div className="text-sm font-semibold text-blue-100">{experiences[0]?.organization || 'Active'}</div>
              </div>
            </div>

            <div className="mt-8 space-y-3">
              <p className="text-xs uppercase tracking-[0.15em] text-slate-300">Highlights</p>
              <div className="grid gap-3">
                {['Scaled teams to deliver on tight deadlines', 'Designed reliable delivery playbooks', 'Shipped production-grade AI and web systems'].map(
                  (highlight) => (
                    <div
                      key={highlight}
                      className="flex items-center gap-3 rounded-lg border border-blue-400/20 bg-blue-500/10 px-3 py-2 text-sm text-blue-50"
                    >
                      <div className="h-1.5 w-1.5 rounded-full bg-blue-300" />
                      <span>{highlight}</span>
                    </div>
                  )
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
};

export default Experience;
