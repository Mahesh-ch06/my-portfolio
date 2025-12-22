import { useEffect, useRef, useState } from 'react';
import { Activity, CloudCog, Cpu, GraduationCap, Rocket, ShieldCheck, Sparkles } from 'lucide-react';

const About = () => {
  const [isVisible, setIsVisible] = useState(false);
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && setIsVisible(true),
      { threshold: 0.15, rootMargin: '40px 0px -40px 0px' }
    );

    const current = sectionRef.current;
    if (current) observer.observe(current);
    return () => {
      if (current) observer.unobserve(current);
    };
  }, []);

  const capabilityAreas = [
    {
      icon: Cpu,
      title: 'Systems Thinking',
      detail: 'Designing flows that stay reliable under load—no brittle edges when things scale.',
      tone: 'from-indigo-500/90 via-sky-500/80 to-cyan-500/80'
    },
    {
      icon: CloudCog,
      title: 'Full-Stack & Cloud',
      detail: 'React + Node.js + Firebase with a cloud-first mindset and clean deployment stories.',
      tone: 'from-emerald-500/90 via-teal-500/80 to-cyan-400/80'
    },
    {
      icon: ShieldCheck,
      title: 'Reliable Delivery',
      detail: 'Prefer repeatable builds, linted pipelines, and observability baked in early.',
      tone: 'from-slate-500/90 via-gray-500/80 to-indigo-400/80'
    },
    {
      icon: Sparkles,
      title: 'Product Sense',
      detail: 'Ship features that move a metric, not just a checklist—measure, iterate, harden.',
      tone: 'from-fuchsia-500/90 via-purple-500/80 to-indigo-400/80'
    }
  ];

  const signals = [
    { label: 'Academic', value: 'CGPA 9.0', note: 'CSE (AI & ML), SR University' },
    { label: 'Experience', value: '2+ years', note: 'Full-stack & community leadership' },
    { label: 'Leadership', value: 'AIML Club Chair', note: 'Workshops, hackathons, mentoring' },
    { label: 'Projects', value: 'Mission-ready', note: 'CodeVerse Studio, CampusConnect, AIML Club' }
  ];

  const recentOps = [
    {
      title: 'CodeVerse Studio',
      role: 'Founder & Lead Full-Stack',
      impact: 'Bespoke web builds with automated intake, payments, and client comms.',
      status: 'Remote · Feb 2025 – Present'
    },
    {
      title: 'CampusConnect 1.0',
      role: 'Founder / Full-stack',
      impact: 'Smart campus platform: auth, ordering, ops dashboard.',
      status: 'Demo window: late 2025'
    },
    {
      title: 'SRU AIML Club',
      role: 'Chair & Web Lead',
      impact: 'Events, workshops, production site, content pipeline.',
      status: 'Active — mentoring juniors'
    }
  ];

  return (
    <section
      id="about"
      ref={sectionRef}
      className="relative overflow-hidden py-14 sm:py-24"
    >
      <div className="absolute inset-0 outline-grid opacity-30 dark:opacity-10" aria-hidden />
      <div className="absolute inset-x-0 top-0 h-80 bg-gradient-to-b from-indigo-500/5 via-sky-500/5 to-transparent dark:from-indigo-400/10 dark:via-cyan-400/10" aria-hidden />

      <div className="shell-grid px-4 sm:px-0">
        <div className={`flex flex-col items-start gap-4 pb-8 sm:pb-10 transition-all duration-700 sm:flex-row sm:items-center sm:justify-between sm:gap-3 ${
          isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
        }`}>
          <div className="flex flex-wrap items-center gap-3">
            <span className="metric-pill text-[11px] tracking-[0.28em] uppercase">About</span>
            <p className="text-[13px] text-gray-600 dark:text-gray-300 sm:text-sm">Reliability-first builder with a campus innovation streak.</p>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.3em] text-gray-400 sm:self-end">
            <Activity className="h-4 w-4 text-indigo-500" /> Active profile
          </div>
        </div>

        <div className="grid gap-5 sm:gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          {/* Narrative & recent operations */}
          <div className={`surface-panel relative overflow-hidden p-4 sm:p-6 lg:p-8 transition-all duration-700 ${
            isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
          }`}>
            <div className="absolute inset-0 pointer-events-none bg-gradient-to-br from-indigo-500/5 via-transparent to-cyan-400/5" aria-hidden />

            <div className="relative flex flex-col gap-6 lg:gap-7">
              <div className="flex items-center gap-3">
                <div className="rounded-full bg-indigo-500/10 p-3 text-indigo-500">
                  <Rocket className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gray-400">Ops Brief</p>
                  <h2 className="text-[22px] leading-tight sm:text-2xl lg:text-3xl sm:leading-snug font-semibold text-gray-900 dark:text-white">
                    I ship systems that stay fast, measurable, and human-friendly.
                  </h2>
                </div>
              </div>

              <p className="text-[15px] leading-relaxed text-gray-700 dark:text-gray-200 sm:text-base lg:text-[17px]">
                Currently at SR University (CSE, AI & ML) pairing academic rigor with shipping cadence. I favor small, observable releases, resilient data flows, and interfaces that respect users. Most weeks end with something in production or a sandbox demo.
              </p>

              <div className="grid gap-4 md:grid-cols-2 lg:gap-5">
                {recentOps.map((item) => (
                  <div key={item.title} className="surface-glass rounded-2xl p-4 shadow-sm sm:p-5 lg:p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs uppercase tracking-[0.26em] text-gray-400">{item.role}</p>
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{item.title}</h3>
                      </div>
                      <span className="metric-pill text-[11px] text-indigo-600 dark:text-indigo-200">Live</span>
                    </div>
                    <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">{item.impact}</p>
                    <p className="mt-2 text-xs font-semibold uppercase tracking-[0.24em] text-gray-400">{item.status}</p>
                  </div>
                ))}
              </div>

              <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:gap-5">
                <div className="rounded-2xl border border-black/5 bg-white/80 p-4 lg:p-6 shadow-sm dark:border-white/10 dark:bg-white/5">
                  <p className="text-xs uppercase tracking-[0.26em] text-gray-400">Academic</p>
                  <div className="mt-1 flex items-baseline gap-2 text-2xl font-semibold text-gray-900 dark:text-white lg:mt-2">
                    9.0
                    <span className="text-xs font-semibold text-gray-400">CGPA</span>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-300 lg:mt-1">CSE (AI & ML), SR University</p>
                </div>
                <div className="rounded-2xl border border-black/5 bg-white/80 p-4 lg:p-6 shadow-sm dark:border-white/10 dark:bg-white/5">
                  <p className="text-xs uppercase tracking-[0.26em] text-gray-400">Leadership</p>
                  <div className="mt-1 flex items-baseline gap-2 text-2xl font-semibold text-gray-900 dark:text-white lg:mt-2">
                    AIML Club
                    <span className="text-xs font-semibold text-gray-400">Chair</span>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-300 lg:mt-1">Workshops, hackathons, mentoring.</p>
                </div>
                <div className="rounded-2xl border border-black/5 bg-white/80 p-4 lg:p-6 shadow-sm dark:border-white/10 dark:bg-white/5">
                  <p className="text-xs uppercase tracking-[0.26em] text-gray-400">Build Velocity</p>
                  <div className="mt-1 flex items-baseline gap-2 text-2xl font-semibold text-gray-900 dark:text-white lg:mt-2">
                    Weekly
                    <span className="text-xs font-semibold text-gray-400">ships</span>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-300 lg:mt-1">Feature slices with metrics attached.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Capability map */}
          <div className={`grid gap-4 sm:gap-5 md:grid-cols-2 lg:grid-cols-1 transition-all duration-700 ${
            isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
          }`}>
            <div className="surface-panel p-4 sm:p-6 lg:p-7">
              <div className="flex items-center gap-3 pb-4">
                <GraduationCap className="h-5 w-5 text-indigo-500" />
                <div>
                  <p className="text-xs uppercase tracking-[0.28em] text-gray-400">Capabilities</p>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">How I operate</h3>
                </div>
              </div>

              <div className="space-y-4">
                {capabilityAreas.map((cap) => (
                  <div key={cap.title} className="relative overflow-hidden rounded-2xl border border-white/50 bg-white/70 p-4 shadow-sm dark:border-white/10 dark:bg-white/5 sm:p-5">
                    <div className={`absolute inset-0 bg-gradient-to-br ${cap.tone} opacity-0 transition-opacity duration-300 hover:opacity-10`} aria-hidden />
                    <div className="relative flex items-start gap-3">
                      <div className="rounded-xl bg-gray-900/90 p-2 text-white shadow-sm dark:bg-white/10">
                        <cap.icon className="h-4 w-4" />
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-gray-900 dark:text-white">{cap.title}</h4>
                        <p className="text-sm text-gray-600 dark:text-gray-300">{cap.detail}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="surface-panel flex flex-col gap-4 lg:gap-5 p-4 sm:p-6 lg:p-7">
              <div className="flex items-center gap-3">
                <ShieldCheck className="h-5 w-5 text-emerald-500" />
                <div>
                  <p className="text-xs uppercase tracking-[0.28em] text-gray-400">Signals</p>
                  <h3 className="text-base font-semibold text-gray-900 dark:text-white lg:text-lg">What you can expect</h3>
                </div>
              </div>

              <div className="grid gap-3.5 lg:gap-4">
                {signals.map((signal) => (
                  <div key={signal.label} className="surface-glass flex items-center justify-between rounded-2xl px-3 py-3.5 sm:px-4 lg:px-5 lg:py-4">
                    <div className="pr-2">
                      <p className="text-[10px] uppercase tracking-[0.24em] text-gray-400 sm:text-[11px] lg:text-xs">{signal.label}</p>
                      <p className="text-[13px] leading-relaxed font-semibold text-gray-900 dark:text-white sm:text-sm lg:text-base lg:leading-relaxed">{signal.note}</p>
                    </div>
                    <span className="metric-pill shrink-0 px-3 py-1 text-[10px] text-indigo-600 dark:text-indigo-200 sm:text-[11px] lg:px-3.5 lg:py-1.5">{signal.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default About;