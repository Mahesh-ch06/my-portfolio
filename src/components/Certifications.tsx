import React from 'react';
import { Award, Calendar, ExternalLink, Medal, Star, Trophy } from 'lucide-react';

const Certifications = () => {
  const certifications = [
    {
      title: 'AWS Academy Cloud Foundations',
      issuer: 'Amazon Web Services',
      date: '2023',
      description: 'Foundational understanding of AWS cloud services and architecture.',
      badge: '/image copy.png',
      credentialUrl: '#',
      skills: ['AWS', 'Cloud Computing', 'Architecture', 'Security']
    },
    {
      title: 'Foundations of AI and Machine Learning',
      issuer: 'Google AI',
      date: '2023',
      description: 'Comprehensive understanding of AI and ML fundamentals and applications.',
      badge: '/image.png',
      credentialUrl: '#',
      skills: ['AI', 'Machine Learning', 'Neural Networks', 'Data Science']
    },
    {
      title: 'Computer Networking Certificate',
      issuer: 'Cisco',
      date: '2023',
      description: 'Advanced concepts in computer networking and network security.',
      badge: '/image copy copy.png',
      credentialUrl: '#',
      skills: ['Networking', 'Security', 'Protocols', 'Infrastructure']
    },
    {
      title: 'Operating Systems & Computer Networks',
      issuer: 'Saylor Academy',
      date: '2022',
      description: 'In-depth study of operating systems principles and network fundamentals.',
      badge: '/image copy copy copy copy.png',
      credentialUrl: '#',
      skills: ['Operating Systems', 'System Design', 'Networks', 'Performance']
    },
    {
      title: 'Java (Intermediate)',
      issuer: 'HackerRank',
      date: '2022',
      description: 'Intermediate-level Java programming skills and problem-solving abilities.',
      badge: '/image copy copy copy.png',
      credentialUrl: '#',
      skills: ['Java', 'Programming', 'Problem Solving', 'Algorithms']
    }
  ];

  const hackathons = [
    {
      title: 'Anveshan International Hackathon',
      year: '2025',
      placement: 'Finalist',
      location: 'Chitkara University, Punjab',
      description: 'Represented SR University against top global teams.',
      icon: '🌍',
      color: 'blue',
      achievement: 'International Level Representation'
    },
    {
      title: 'Anveshan Hackathon (Zonal)',
      year: '2025',
      placement: '2nd Place',
      location: 'M. S. Ramaiah University, Bangalore',
      description: 'Secured 2nd place and qualified for the international round.',
      icon: '🥈',
      color: 'yellow',
      achievement: 'Qualified for International Round'
    },
    {
      title: 'CodeXccelerate Hackathon',
      year: '2025',
      placement: 'Participant',
      location: 'Gateway Institute of Engineering & Technology, Delhi Sonipat',
      description: 'Delivered features in a 72-hour national coding sprint.',
      icon: '💻',
      color: 'blue',
      achievement: 'National-level Participation'
    }
  ];

  const awards = [
    {
      title: 'Academic Excellence Award',
      year: '2024-2025',
      description: 'Top-performing student in the AI & ML department.',
      icon: '🎓',
      category: 'Academic'
    },
    {
      title: 'Academic Excellence Award',
      year: '2025-2026',
      description: 'Semester topper for consistent academic excellence.',
      icon: '🎓',
      category: 'Academic'
    },
    {
      title: 'Hackathon Achievement Award',
      year: '2025',
      description: '2nd place at the Zonal Anveshan Hackathon 2025.',
      icon: '🏆',
      category: 'Competition'
    },
    {
      title: 'Innovation Excellence',
      year: '2024',
      description: 'Recognized for innovative project contributions and leadership.',
      icon: '💡',
      category: 'Innovation'
    }
  ];

  return (
    <section
      id="certifications"
      className="relative overflow-hidden bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 py-20 text-white"
    >
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(180deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:80px_80px]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-[radial-gradient(circle_at_30%_10%,rgba(56,189,248,0.15),transparent_45%),radial-gradient(circle_at_70%_20%,rgba(99,102,241,0.18),transparent_40%)]" />

      <div className="shell-grid relative space-y-12">
        <div className="flex flex-col gap-4 text-center">
          <div className="mx-auto w-fit rounded-full border border-white/10 bg-white/5 px-4 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-blue-200">
            Proof of Work
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white">Achievements Board</h2>
          <p className="mx-auto max-w-3xl text-base sm:text-lg text-slate-200/80">
            Certifications, hackathons, and awards that validate technical depth and delivery under pressure.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1.2fr,1fr]">
          <div className="grid gap-6">
            <div className="surface-panel border-white/10 bg-white/5 p-6">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-blue-200">Hackathons</p>
                  <h3 className="text-xl font-semibold text-white">Competition Log</h3>
                </div>
                <div className="rounded-full border border-yellow-200/30 bg-yellow-400/10 px-3 py-1 text-xs font-semibold text-yellow-100">
                  Impact
                </div>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {hackathons.map((hackathon) => (
                  <div
                    key={hackathon.title}
                    className="group rounded-xl border border-white/10 bg-gradient-to-br from-slate-900/80 via-slate-900 to-slate-950 p-4 shadow-[0_20px_60px_rgba(0,0,0,0.35)] transition-all duration-300 hover:-translate-y-1 hover:border-blue-300/40"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/10 text-lg">{hackathon.icon}</div>
                        <div>
                          <p className="text-xs text-blue-100">{hackathon.year}</p>
                          <h4 className="text-sm font-semibold text-white">{hackathon.title}</h4>
                        </div>
                      </div>
                      <span className="rounded-full border border-white/10 bg-white/5 px-2 py-1 text-[11px] font-semibold text-slate-200">
                        {hackathon.placement}
                      </span>
                    </div>
                    <p className="mt-3 text-sm text-slate-200/80">{hackathon.description}</p>
                    <div className="mt-3 flex items-center gap-2 text-xs text-blue-100">
                      <Star className="h-4 w-4" />
                      <span>{hackathon.achievement}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="surface-panel border-white/10 bg-white/5 p-6">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-blue-200">Recognition</p>
                  <h3 className="text-xl font-semibold text-white">Awards Shelf</h3>
                </div>
                <div className="rounded-full border border-emerald-300/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-100">
                  Verified
                </div>
              </div>
              <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                {awards.map((award) => (
                  <div
                    key={award.title + award.year}
                    className="flex flex-col gap-2 rounded-lg border border-white/10 bg-white/5 p-3 text-sm text-slate-100"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-lg">{award.icon}</div>
                      <span className="rounded-full border border-white/10 bg-white/5 px-2 py-1 text-[11px] font-semibold text-blue-100">
                        {award.year}
                      </span>
                    </div>
                    <h4 className="text-base font-semibold text-white">{award.title}</h4>
                    <p className="text-slate-200/80">{award.description}</p>
                    <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-blue-200">{award.category}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <aside className="surface-panel border-white/10 bg-gradient-to-b from-slate-900/80 via-slate-900 to-slate-950 p-6 sm:p-8">
            <div className="flex items-center justify-between border-b border-white/5 pb-4">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-blue-200">Credentials</p>
                <h3 className="text-xl font-semibold text-white">Certifications</h3>
              </div>
              <div className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-semibold text-slate-100">{certifications.length} listed</div>
            </div>

            <div className="mt-6 grid gap-4">
              {certifications.map((cert) => (
                <div
                  key={cert.title}
                  className="flex flex-col gap-3 rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-slate-100"
                >
                  <div className="flex items-start gap-3">
                    <div className="h-12 w-12 overflow-hidden rounded-lg border border-white/10 bg-white/10">
                      <img
                        src={cert.badge}
                        alt={`${cert.issuer} badge`}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-base font-semibold text-white">{cert.title}</h4>
                        <span className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-2 py-1 text-[11px] font-semibold text-blue-100">
                          <Calendar className="h-4 w-4" />
                          {cert.date}
                        </span>
                      </div>
                      <p className="text-xs uppercase tracking-[0.12em] text-blue-200">{cert.issuer}</p>
                    </div>
                  </div>

                  <p className="text-slate-200/80">{cert.description}</p>

                  <div className="flex flex-wrap gap-2">
                    {cert.skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-full border border-emerald-300/30 bg-emerald-500/10 px-2 py-1 text-[11px] font-semibold text-emerald-100"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>

                  <a
                    href={cert.credentialUrl}
                    className="inline-flex items-center gap-2 text-[13px] font-semibold text-blue-100 transition-all duration-200 hover:translate-x-1"
                  >
                    View credential
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </div>
              ))}
            </div>
          </aside>
        </div>

        <div className="surface-panel border-white/10 bg-gradient-to-r from-slate-900 via-slate-900 to-black p-6 text-white">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-center">
              <p className="text-sm text-slate-200">Hackathon podiums</p>
              <p className="mt-2 text-2xl font-semibold text-yellow-200">2</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-center">
              <p className="text-sm text-slate-200">Certifications</p>
              <p className="mt-2 text-2xl font-semibold text-blue-200">{certifications.length}</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-center">
              <p className="text-sm text-slate-200">Awards logged</p>
              <p className="mt-2 text-2xl font-semibold text-emerald-200">{awards.length}</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-center">
              <p className="text-sm text-slate-200">Current CGPA</p>
              <p className="mt-2 text-2xl font-semibold text-purple-200">9.0</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Certifications;
