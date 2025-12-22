import React from 'react';
import { Brain, Code, Cpu, Layers, Radar } from 'lucide-react';
// @ts-ignore
import maheshInfo from '../data/portfolioData';

interface SkillCategory {
  title: string;
  icon: React.ElementType;
  accent: string;
  skills: string[];
}

const Skills: React.FC = () => {
  const categories: SkillCategory[] = [
    { title: 'Languages', icon: Code, accent: 'from-blue-400 to-cyan-400', skills: maheshInfo.skills.languages },
    { title: 'Frameworks', icon: Layers, accent: 'from-emerald-400 to-green-500', skills: maheshInfo.skills.frameworks },
    { title: 'Cloud & Tech', icon: Cpu, accent: 'from-purple-400 to-indigo-500', skills: maheshInfo.skills.technologies },
    { title: 'Tools', icon: Radar, accent: 'from-orange-400 to-amber-500', skills: maheshInfo.skills.tools },
    { title: 'Core Competencies', icon: Brain, accent: 'from-teal-400 to-cyan-500', skills: maheshInfo.skills.areas }
  ];

  return (
    <section
      id="skills"
      className="relative overflow-hidden bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 py-20 text-white"
    >
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(180deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:80px_80px]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-[radial-gradient(circle_at_30%_20%,rgba(56,189,248,0.15),transparent_45%),radial-gradient(circle_at_70%_10%,rgba(99,102,241,0.18),transparent_40%)]" />

      <div className="shell-grid relative space-y-12">
        <div className="flex flex-col gap-4 text-center">
          <div className="mx-auto w-fit rounded-full border border-white/10 bg-white/5 px-4 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-blue-200">
            Capabilities Matrix
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white">Systems Toolkit</h2>
          <p className="mx-auto max-w-3xl text-base sm:text-lg text-slate-200/80">
            A compact inventory of the stacks, runtimes, and cloud services I deploy to ship resilient products.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[2fr,1fr]">
          <div className="grid gap-4 md:grid-cols-2">
            {categories.map((category) => (
              <article
                key={category.title}
                className="surface-panel relative overflow-hidden border-white/10 bg-white/5 p-5 transition-all duration-300 hover:-translate-y-1 hover:border-cyan-300/40"
              >
                <div className="absolute inset-0 opacity-10">
                  <div className={`absolute right-4 top-4 h-16 w-16 rounded-full bg-gradient-to-br ${category.accent} blur-2xl`} />
                </div>

                <div className="relative flex items-center justify-between gap-3">
                  <div className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${category.accent}`}>
                    <category.icon className="h-5 w-5 text-slate-950" />
                  </div>
                  <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-semibold text-slate-200">
                    {category.skills.length} items
                  </span>
                </div>
                <h3 className="relative mt-4 text-lg font-semibold text-white">{category.title}</h3>
                <div className="mt-3 grid gap-2 text-sm text-slate-100">
                  {category.skills.map((skill) => (
                    <div
                      key={skill}
                      className="flex items-center gap-3 rounded-lg border border-white/5 bg-white/5 px-3 py-2"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-blue-300" />
                      <span>{skill}</span>
                    </div>
                  ))}
                </div>
              </article>
            ))}
          </div>

          <aside className="surface-panel border-white/10 bg-gradient-to-b from-slate-900/80 via-slate-900 to-slate-950 p-6 sm:p-7">
            <div className="flex items-center justify-between border-b border-white/5 pb-4">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-blue-200">System Health</p>
                <h3 className="text-xl font-semibold text-white">Capability Snapshot</h3>
              </div>
              <div className="rounded-full border border-emerald-300/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-100">
                Verified
              </div>
            </div>

            <div className="mt-5 grid gap-3 text-sm text-slate-100">
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-3">
                <span>Languages</span>
                <span className="text-lg font-semibold">{maheshInfo.skills.languages.length}</span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-3">
                <span>Frameworks</span>
                <span className="text-lg font-semibold">{maheshInfo.skills.frameworks.length}</span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-3">
                <span>Cloud & Tech</span>
                <span className="text-lg font-semibold">{maheshInfo.skills.technologies.length}</span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-3">
                <span>Years building</span>
                <span className="text-lg font-semibold">{maheshInfo.profile.yearsOfExperience}+</span>
              </div>
            </div>

            <div className="mt-6 space-y-3 text-sm text-slate-200">
              <p className="text-xs uppercase tracking-[0.15em] text-slate-400">Operating principles</p>
              <div className="grid gap-2">
                {['Bias for maintainable systems', 'Cloud-first, secure by design', 'Measurable performance wins'].map((item) => (
                  <div
                    key={item}
                    className="flex items-center gap-3 rounded-lg border border-blue-400/20 bg-blue-500/10 px-3 py-2 text-blue-50"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-blue-300" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
};

export default Skills;
