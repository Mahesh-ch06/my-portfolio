import React, { useState, useEffect, useMemo } from 'react';
import { Command, Menu, X, Sparkles, ArrowUpRight } from 'lucide-react';
import ThemeToggle from './ThemeToggle';

const NAV_LINKS = [
  { label: 'Overview', id: 'home' },
  { label: 'About', id: 'about' },
  { label: 'Projects', id: 'projects' },
  { label: 'Experience', id: 'experience' },
  { label: 'Contact', id: 'contact' }
];

const Header = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      const scrolled = window.scrollY;
      const height = document.body.scrollHeight - window.innerHeight;
      setIsScrolled(scrolled > 24);
      setScrollProgress(Math.min(100, Math.max(0, (scrolled / height) * 100)));
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollTo = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
    setMenuOpen(false);
  };

  const navContent = useMemo(() => (
    <ul className="flex flex-col gap-3 text-sm font-medium text-gray-500 dark:text-gray-300 lg:flex-row lg:items-center lg:gap-6">
      {NAV_LINKS.map(({ label, id }) => (
        <li key={id}>
          <button
            onClick={() => scrollTo(id)}
            className="inline-flex items-center gap-2 rounded-full px-3 py-1 transition-colors hover:text-gray-900 dark:hover:text-white"
          >
            <span className="text-xs font-semibold uppercase tracking-[0.12em] text-gray-400 dark:text-gray-500">
              {label}
            </span>
          </button>
        </li>
      ))}
    </ul>
  ), []);

  return (
    <header className="fixed inset-x-0 top-0 z-50 flex flex-col items-center gap-2 px-4 pt-4 sm:px-6 lg:px-8">
      <div className={`surface-panel flex w-full max-w-6xl items-center justify-between rounded-[2rem] border border-white/20 px-4 py-2 text-sm shadow-[0_25px_80px_rgba(15,23,42,0.12)] backdrop-blur-2xl transition-all duration-500 dark:border-white/10 ${
        isScrolled ? 'bg-white/75 dark:bg-white/5' : 'bg-white/40 dark:bg-white/[0.03]'
      }`}>
        <button
          onClick={() => scrollTo('home')}
          className="flex items-center gap-2 rounded-full border border-black/5 bg-white/80 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-gray-800 shadow-sm transition-colors hover:text-indigo-600 dark:border-white/10 dark:bg-white/10 dark:text-gray-100"
        >
          <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
          Mahesh
        </button>

        <div className="hidden lg:flex">{navContent}</div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => scrollTo('contact')}
            className="group hidden items-center gap-2 rounded-full border border-black/5 bg-white/80 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-gray-600 transition-all hover:border-black/10 hover:text-gray-900 dark:border-white/10 dark:bg-white/5 dark:text-gray-300 lg:flex"
          >
            <ArrowUpRight className="h-3.5 w-3.5" />
            Let's Talk
          </button>
          <ThemeToggle />
          <button
            onClick={() => setMenuOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-black/10 bg-white/80 text-gray-900 transition hover:border-black/20 dark:border-white/10 dark:bg-white/10 dark:text-white lg:hidden"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          >
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="surface-panel w-full max-w-6xl rounded-[1.75rem] border border-white/30 p-6 text-sm shadow-[0_35px_120px_rgba(15,23,42,0.18)] backdrop-blur-xl lg:hidden">
          {navContent}
          <div className="mt-6 flex flex-col gap-3">
            <button
              onClick={() => scrollTo('projects')}
              className="surface-glass inline-flex items-center justify-between rounded-2xl px-4 py-3 text-left text-gray-800 transition hover:ring-2 hover:ring-indigo-200 dark:text-gray-100"
            >
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gray-400">Work</p>
                <p className="font-semibold">Explore the build log</p>
              </div>
              <ArrowUpRight className="h-4 w-4" />
            </button>
            <button
              onClick={() => scrollTo('contact')}
              className="surface-glass inline-flex items-center justify-between rounded-2xl px-4 py-3 text-left text-gray-800 transition hover:ring-2 hover:ring-indigo-200 dark:text-gray-100"
            >
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gray-400">Open for</p>
                <p className="font-semibold">Software roles & collabs</p>
              </div>
              <Command className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <div className="h-1 w-full max-w-5xl overflow-hidden rounded-full bg-gray-200/60 dark:bg-white/10">
        <div
          className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-purple-500 to-sky-400 transition-all"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>
    </header>
  );
};

export default Header;