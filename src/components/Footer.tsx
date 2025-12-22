import React from 'react';
import { ArrowUp, Code, Github, Heart, Linkedin, Mail, MapPin, Phone } from 'lucide-react';

const Footer = () => {
  const currentYear = new Date().getFullYear();

  const quickLinks = [
    { name: 'Home', href: '#home' },
    { name: 'About', href: '#about' },
    { name: 'Projects', href: '#projects' },
    { name: 'Skills', href: '#skills' },
    { name: 'Contact', href: '#contact' }
  ];

  const socialLinks = [
    { icon: Github, href: 'https://github.com/Mahesh-ch06', label: 'GitHub' },
    { icon: Linkedin, href: 'https://www.linkedin.com/in/mahesh-chitikeshi-b7a0982b9/', label: 'LinkedIn' },
    { icon: Mail, href: 'mailto:chitikeshimahesh6@gmail.com', label: 'Email' }
  ];

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  return (
    <footer className="relative overflow-hidden border-t border-white/5 bg-[#05060c] text-gray-100">
      <div className="absolute inset-0 outline-grid opacity-10" aria-hidden />
      <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-indigo-500/10 via-sky-500/5 to-transparent" aria-hidden />

      <div className="shell-grid relative py-12 sm:py-16 lg:py-20">
        <div className="mb-10 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="metric-pill text-[11px] tracking-[0.28em] uppercase">Footer</span>
            <p className="text-sm text-gray-400">Mission control: status, links, and ops channels.</p>
          </div>
          <button
            onClick={scrollToTop}
            className="metric-pill bg-indigo-600 text-white shadow-lg shadow-indigo-600/30 hover:-translate-y-1 transition-transform"
          >
            <ArrowUp className="h-4 w-4" />
            Surface level
          </button>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.25fr_0.9fr_0.9fr]">
          <div className="surface-panel relative overflow-hidden p-6 sm:p-8">
            <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 via-transparent to-cyan-400/10" aria-hidden />
            <div className="relative flex flex-col gap-6">
              <div className="flex items-center gap-3">
                <span className="rounded-full bg-white/10 p-3 text-indigo-300">
                  <Code className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-xs uppercase tracking-[0.28em] text-gray-400">Mahesh Ops</p>
                  <h3 className="text-2xl font-semibold text-white">Full-stack builder with cloud-first bias.</h3>
                </div>
              </div>

              <p className="text-sm leading-relaxed text-gray-300">
                Architecting reliable web systems with shipping cadence and observable outcomes. I design flows that stay quick under load and interfaces that respect users.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <span className="metric-pill bg-white/5 text-indigo-200">Open for internships</span>
                <span className="metric-pill bg-white/5 text-cyan-200">CampusConnect · AIML Club</span>
              </div>

              <div className="flex items-center gap-3">
                {socialLinks.map((social) => (
                  <a
                    key={social.label}
                    href={social.href}
                    aria-label={social.label}
                    className="surface-glass flex h-12 w-12 items-center justify-center rounded-xl transition hover:-translate-y-1 hover:ring-2 hover:ring-indigo-300/60"
                  >
                    <social.icon className="h-5 w-5 text-gray-100" />
                  </a>
                ))}
              </div>
            </div>
          </div>

          <div className="surface-panel p-6 sm:p-7">
            <p className="text-xs uppercase tracking-[0.28em] text-gray-400">Navigation</p>
            <h4 className="mt-2 text-lg font-semibold text-white">Quick links</h4>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
              {quickLinks.map((link) => (
                <a
                  key={link.name}
                  href={link.href}
                  className="surface-glass flex items-center justify-between rounded-2xl px-4 py-3 text-sm font-medium text-gray-100 transition hover:-translate-y-1 hover:ring-2 hover:ring-indigo-300/60"
                >
                  <span>{link.name}</span>
                  <span className="text-[10px] uppercase tracking-[0.28em] text-indigo-200">Go</span>
                </a>
              ))}
            </div>
          </div>

          <div className="surface-panel flex flex-col gap-4 p-6 sm:p-7">
            <div>
              <p className="text-xs uppercase tracking-[0.28em] text-gray-400">Contact</p>
              <h4 className="mt-2 text-lg font-semibold text-white">Get in touch</h4>
            </div>

            <div className="space-y-3 text-sm text-gray-200">
              <div className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 text-indigo-300" />
                <span>Warangal, Telangana · Remote friendly</span>
              </div>
              <div className="flex items-start gap-2">
                <Mail className="mt-0.5 h-4 w-4 text-indigo-300" />
                <a href="mailto:chitikeshimahesh6@gmail.com" className="hover:text-indigo-200">chitikeshimahesh6@gmail.com</a>
              </div>
              <div className="flex items-start gap-2">
                <Phone className="mt-0.5 h-4 w-4 text-indigo-300" />
                <a href="tel:+917013295712" className="hover:text-indigo-200">+91 7013295712</a>
              </div>
            </div>

            <div className="surface-glass rounded-2xl p-4 text-sm text-gray-100">
              <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-indigo-200">Currently seeking</p>
              <p className="mt-2 leading-relaxed text-gray-200">B.Tech in Computer Science and Engineering @ SR University.</p>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-4 border-t border-white/10 py-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-sm text-gray-400">
            <span>© {currentYear} Mahesh.</span>
            <Heart className="h-4 w-4 text-rose-400" />
            <span>Designed & developed by Mahesh.</span>
          </div>
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.3em] text-gray-400">
            <span className="h-2 w-2 rounded-full bg-green-400 shadow-[0_0_0_6px_rgba(74,222,128,0.25)]" />
            Live signal nominal
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
