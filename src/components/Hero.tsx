import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { ArrowUpRight, Download, Github, Linkedin, Mail, Calendar, MapPin, Activity, Eye } from 'lucide-react';
import ResumeViewer from './ResumeViewer';

const Hero = React.memo(() => {
  const [isResumeOpen, setIsResumeOpen] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 100);
    return () => clearTimeout(timer);
  }, []);

  const scrollToSection = useCallback((sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  }, []);

  const handleDownloadResume = useCallback(() => {
    const link = document.createElement('a');
    link.href = '/Resume_Mahesh.pdf';
    link.download = 'Mahesh_Resume.pdf';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, []);

  const openResumeViewer = useCallback(() => setIsResumeOpen(true), []);
  const closeResumeViewer = useCallback(() => setIsResumeOpen(false), []);

  const socialLinks = useMemo(() => [
    { href: 'https://github.com/Mahesh-ch06', label: 'GitHub', icon: Github },
    { href: 'https://www.linkedin.com/in/chitikeshimahesh/', label: 'LinkedIn', icon: Linkedin },
    { href: 'mailto:chitikeshimahesh6@gmail.com', label: 'Email', icon: Mail }
  ], []);

  const heroMetrics = [
    { label: 'Focus', value: 'Full-Stack & Cloud' },
    { label: 'Experience', value: '2+ Years' },
    { label: 'Status', value: 'Open for Internships' }
  ];

  const availability = [
    { label: 'Current Build', value: 'CampusConnect 1.0' },
    { label: 'Next Window', value: 'Jan 2026' }
  ];

  return (
    <>
      <section id="home" className="relative min-h-screen bg-gradient-to-b from-white via-[#f7f8fb] to-white dark:from-[#05060c] dark:via-[#0a0c16] dark:to-[#05060c]">
        <div className="absolute inset-0 outline-grid opacity-40 dark:opacity-10" aria-hidden />
        <div className="spotlight-mask absolute inset-x-0 top-0 h-[720px]" aria-hidden />

        <div className="relative z-10 mx-auto flex min-h-screen max-w-6xl flex-col justify-center px-4 py-24 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-[1.05fr_0.85fr] lg:items-center">
            <div className="space-y-10 motion-fade-slide">
              <div className="inline-flex items-center gap-2 rounded-full border border-black/5 bg-white/80 px-4 py-2 text-xs font-semibold uppercase tracking-[0.25em] text-gray-500 shadow-sm dark:border-white/10 dark:bg-white/5">
                <span>Mahesh Chitikeshi</span>
                <span className="text-indigo-500">/ Engineer</span>
              </div>

              <div className="space-y-6">
                <p className="section-label">SR University · CSE (AI & ML)</p>
                <h1 className="text-gradient-primary text-4xl font-semibold leading-tight sm:text-5xl lg:text-[56px]">
                  I architect reliable web systems with academic rigor and startup speed.
                </h1>
                <p className="text-lg leading-relaxed text-gray-600 dark:text-gray-300">
                  Blending full-stack engineering with hands-on leadership from SR University. I enjoy converting ambiguous campus problems into measurable products—currently proving that with CampusConnect and community platforms.
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <button
                  onClick={() => scrollToSection('projects')}
                  className="flex items-center justify-between rounded-2xl bg-gray-900 px-6 py-4 text-left text-white shadow-xl shadow-gray-900/20 transition hover:-translate-y-1 hover:bg-gray-800 dark:bg-white/90 dark:text-gray-900"
                >
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-400">Live Case Studies</p>
                    <p className="text-xl font-semibold">Projects & Outcomes</p>
                  </div>
                  <ArrowUpRight className="h-5 w-5" />
                </button>
                <button
                  onClick={openResumeViewer}
                  className="surface-glass flex flex-1 items-center justify-between rounded-2xl px-6 py-4 text-left text-gray-800 transition hover:ring-2 hover:ring-indigo-200 dark:text-gray-100"
                >
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-400">Resume</p>
                    <p className="text-xl font-semibold">View Snapshot</p>
                  </div>
                  <Eye className="h-5 w-5" />
                </button>
              </div>

              <div className="flex flex-wrap gap-4">
                {socialLinks.map(({ href, label, icon: Icon }) => (
                  <a
                    key={label}
                    href={href}
                    target={href.startsWith('mailto:') ? '_self' : '_blank'}
                    rel={href.startsWith('mailto:') ? undefined : 'noopener noreferrer'}
                    className="surface-glass group flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-gray-600 transition hover:ring-2 hover:ring-indigo-200 dark:text-gray-200"
                  >
                    <Icon className="h-4 w-4 text-gray-400 transition group-hover:text-indigo-500" />
                    {label}
                  </a>
                ))}
                <button
                  onClick={handleDownloadResume}
                  className="metric-pill text-xs uppercase tracking-[0.2em]"
                >
                  <Download className="h-3 w-3" />
                  Download Resume
                </button>
              </div>
            </div>

            <div className={`status-console ${isVisible ? 'motion-fade-slide' : ''}`}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gray-400">Availability</p>
                  <p className="text-lg font-semibold text-gray-900 dark:text-white">Open to software internships</p>
                </div>
                <span className="metric-pill bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300">
                  <Activity className="h-3.5 w-3.5" /> Active
                </span>
              </div>

              <div className="grid gap-3">
                {heroMetrics.map((metric) => (
                  <div key={metric.label} className="surface-glass flex items-center justify-between rounded-2xl px-4 py-3">
                    <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gray-400">{metric.label}</p>
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">{metric.value}</p>
                  </div>
                ))}
              </div>

              <div className="surface-glass rounded-2xl p-4">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.3em] text-gray-400">
                  <Calendar className="h-3.5 w-3.5" /> Timeline
                </div>
                <div className="mt-3 space-y-2 text-sm font-medium text-gray-800 dark:text-gray-100">
                  {availability.map((slot) => (
                    <div key={slot.label} className="flex items-center justify-between rounded-xl bg-white/80 px-4 py-2 text-gray-900 shadow-sm dark:bg-white/10 dark:text-gray-100">
                      <span className="text-xs uppercase tracking-[0.2em] text-gray-400">{slot.label}</span>
                      <span>{slot.value}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="surface-glass flex items-center gap-3 rounded-2xl px-4 py-3">
                <MapPin className="h-4 w-4 text-indigo-500" />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gray-400">Based in</p>
                  <p className="font-semibold text-gray-900 dark:text-white">Warangal, Telangana • Remote friendly</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-white dark:from-[#05060c]" aria-hidden />
      </section>

      <ResumeViewer isOpen={isResumeOpen} onClose={closeResumeViewer} />
    </>
  );
});

Hero.displayName = 'Hero';

export default Hero;
