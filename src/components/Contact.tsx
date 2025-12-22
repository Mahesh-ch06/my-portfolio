import React, { useState } from 'react';
import { Check, Download, Eye, Github, Linkedin, Mail, MapPin, Phone, Send, X } from 'lucide-react';

const Contact = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: ''
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<string | null>(null);
  const [isResumeOpen, setIsResumeOpen] = useState(false);
  const [showSuccessScreen, setShowSuccessScreen] = useState(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitStatus(null);

    try {
      const formDataToSend = new FormData();
      formDataToSend.append('access_key', '63fd6017-7d0b-452d-989b-935be400eea1');
      formDataToSend.append('name', formData.name);
      formDataToSend.append('email', formData.email);
      formDataToSend.append('subject', formData.subject);
      formDataToSend.append('message', formData.message);
      formDataToSend.append('botcheck', '');
      formDataToSend.append('from_name', 'Portfolio Contact Form');
      formDataToSend.append('to_name', 'Mahesh');

      const response = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        body: formDataToSend
      });

      const data = await response.json();

      if (data.success) {
        setSubmitStatus('success');
        setFormData({ name: '', email: '', subject: '', message: '' });
        setShowSuccessScreen(true);
        setTimeout(() => setShowSuccessScreen(false), 4000);
      } else {
        setSubmitStatus('error');
      }
    } catch (error) {
      setSubmitStatus('error');
    } finally {
      setIsSubmitting(false);
      setTimeout(() => setSubmitStatus(null), 5000);
    }
  };

  const handleDownloadResume = () => {
    const link = document.createElement('a');
    link.href = '/Resume_Mahesh.pdf';
    link.download = 'Mahesh_Resume.pdf';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const contactInfo = [
    {
      icon: Mail,
      label: 'Email',
      value: 'chitikeshimahesh6@gmail.com',
      href: 'mailto:chitikeshimahesh6@gmail.com'
    },
    {
      icon: Phone,
      label: 'Phone',
      value: '+91 7013295712',
      href: 'tel:+917013295712'
    },
    {
      icon: MapPin,
      label: 'Location',
      value: 'Warangal, Telangana, India',
      href: 'https://maps.google.com/?q=Warangal,Telangana,India'
    }
  ];

  const socialLinks = [
    { icon: Github, label: 'GitHub', href: 'https://github.com/Mahesh-ch06' },
    { icon: Linkedin, label: 'LinkedIn', href: 'https://www.linkedin.com/in/mahesh-chitikeshi-b7a0982b9/' }
  ];

  return (
    <>
      <section className="relative overflow-hidden bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 py-20 text-white" id="contact">
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(180deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:80px_80px]" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-[radial-gradient(circle_at_20%_20%,rgba(56,189,248,0.12),transparent_45%),radial-gradient(circle_at_80%_15%,rgba(99,102,241,0.15),transparent_40%)]" />

        <div className="shell-grid relative space-y-10">
          <div className="flex flex-col gap-4 text-center">
            <div className="mx-auto w-fit rounded-full border border-white/10 bg-white/5 px-4 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-blue-200">
              Contact Console
            </div>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white">Open to Collaborate</h2>
            <p className="mx-auto max-w-3xl text-base sm:text-lg text-slate-200/80">
              Reach out for product builds, AI/ML projects, or technical leadership opportunities. Quick responses, zero fluff.
            </p>
          </div>

          <div className="grid gap-8 lg:grid-cols-[1fr,1.1fr]">
            <div className="surface-panel border-white/10 bg-white/5 p-6 sm:p-7 space-y-6">
              <div className="space-y-3">
                <p className="text-xs uppercase tracking-[0.2em] text-blue-200">Signal Paths</p>
                <h3 className="text-xl font-semibold text-white">Direct lines only</h3>
                <p className="text-sm text-slate-200/80">
                  Choose the line that works for you. I respond fastest to concise briefs with timelines and goals.
                </p>
              </div>

              <div className="grid gap-3">
                {contactInfo.map((info) => (
                  <a
                    key={info.label}
                    href={info.href}
                    className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-3 transition-all duration-200 hover:-translate-y-1 hover:border-blue-300/40"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/15 text-blue-100">
                        <info.icon className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-xs uppercase tracking-[0.12em] text-blue-100">{info.label}</p>
                        <p className="text-sm font-semibold text-white">{info.value}</p>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-blue-200">Go</span>
                  </a>
                ))}
              </div>

              <div className="space-y-3">
                <p className="text-xs uppercase tracking-[0.15em] text-blue-200">Social sync</p>
                <div className="flex flex-wrap gap-3">
                  {socialLinks.map((social) => (
                    <a
                      key={social.label}
                      href={social.href}
                      className="group flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-slate-100 transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-300/40"
                    >
                      <social.icon className="h-4 w-4" />
                      <span>{social.label}</span>
                    </a>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-white/10 bg-gradient-to-r from-slate-900 via-slate-900 to-black p-4 text-sm text-slate-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-[0.12em] text-blue-200">Resume</p>
                    <p className="text-base font-semibold text-white">Full dossier</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setIsResumeOpen(true)}
                      className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-100 transition-colors duration-200 hover:border-blue-300/40"
                    >
                      <Eye className="h-4 w-4" />
                      View
                    </button>
                    <button
                      onClick={handleDownloadResume}
                      className="flex items-center gap-2 rounded-lg border border-blue-300/40 bg-blue-500/15 px-3 py-2 text-xs font-semibold text-blue-100 transition-colors duration-200 hover:border-blue-200"
                    >
                      <Download className="h-4 w-4" />
                      Download
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="surface-panel border-white/10 bg-white/5 p-6 sm:p-8">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-blue-200">Message</p>
                  <h3 className="text-xl font-semibold text-white">Send a signal</h3>
                </div>
                <div className="rounded-full border border-emerald-300/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-100">
                  Usually replies fast
                </div>
              </div>

              <form className="grid gap-4" onSubmit={handleSubmit}>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="grid gap-2 text-sm">
                    <label className="text-slate-200" htmlFor="name">Name</label>
                    <input
                      id="name"
                      name="name"
                      onChange={handleInputChange}
                      placeholder="Your name"
                      required
                      value={formData.name}
                      className="rounded-lg border border-white/10 bg-white/5 px-3 py-3 text-white outline-none transition-all duration-200 focus:border-blue-300/60"
                    />
                  </div>
                  <div className="grid gap-2 text-sm">
                    <label className="text-slate-200" htmlFor="email">Email</label>
                    <input
                      id="email"
                      name="email"
                      onChange={handleInputChange}
                      placeholder="you@example.com"
                      required
                      type="email"
                      value={formData.email}
                      className="rounded-lg border border-white/10 bg-white/5 px-3 py-3 text-white outline-none transition-all duration-200 focus:border-blue-300/60"
                    />
                  </div>
                </div>

                <div className="grid gap-2 text-sm">
                  <label className="text-slate-200" htmlFor="subject">Subject</label>
                  <input
                    id="subject"
                    name="subject"
                    onChange={handleInputChange}
                    placeholder="Project brief, role, or idea"
                    required
                    value={formData.subject}
                    className="rounded-lg border border-white/10 bg-white/5 px-3 py-3 text-white outline-none transition-all duration-200 focus:border-blue-300/60"
                  />
                </div>

                <div className="grid gap-2 text-sm">
                  <label className="text-slate-200" htmlFor="message">Message</label>
                  <textarea
                    id="message"
                    name="message"
                    onChange={handleInputChange}
                    placeholder="What do you need? Include scope and timeline."
                    required
                    rows={4}
                    value={formData.message}
                    className="rounded-lg border border-white/10 bg-white/5 px-3 py-3 text-white outline-none transition-all duration-200 focus:border-blue-300/60"
                    style={{ fontSize: '16px' }}
                  />
                </div>

                <button
                  className="flex items-center justify-center gap-2 rounded-lg border border-blue-300/40 bg-blue-500/20 px-4 py-3 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-200"
                  disabled={isSubmitting}
                  type="submit"
                >
                  {isSubmitting ? 'Sending...' : 'Send message'}
                  <Send className="h-4 w-4" />
                </button>

                {submitStatus === 'error' ? (
                  <div className="rounded-lg border border-red-300/40 bg-red-500/10 px-3 py-2 text-sm text-red-100">
                    There was an issue delivering your message. Try again or use email.
                  </div>
                ) : null}
              </form>
            </div>
          </div>
        </div>
      </section>

      {showSuccessScreen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 px-4 py-6 backdrop-blur-sm" role="dialog" aria-label="Message sent" aria-live="assertive">
          <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-white/10 bg-slate-900/90 p-6 text-white shadow-[0_28px_90px_rgba(8,47,73,0.35)]">
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-200/60 to-transparent" aria-hidden="true" />

            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-500/15 ring-1 ring-emerald-300/40">
                <Check className="h-6 w-6 text-emerald-200" />
              </div>
              <div className="space-y-1">
                <p className="text-[11px] uppercase tracking-[0.26em] text-emerald-200/80">Signal received</p>
                <h3 className="text-lg font-semibold">Thanks — I’ll reply shortly</h3>
                <p className="text-sm text-slate-300/80">I aim to respond within one business day, often sooner.</p>
              </div>
              <button
                onClick={() => setShowSuccessScreen(false)}
                className="ml-auto rounded-full border border-white/10 bg-white/5 p-2 text-slate-200 transition hover:border-white/20"
                aria-label="Close success message"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 flex flex-col gap-2 text-sm text-slate-200/90">
              <a
                href="mailto:chitikeshimahesh6@gmail.com"
                className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 font-semibold transition hover:-translate-y-0.5 hover:border-emerald-300/40"
              >
                <Mail className="h-4 w-4 text-emerald-200" />
                Email backup
              </a>
              <a
                href="https://www.linkedin.com/in/mahesh-chitikeshi-b7a0982b9/"
                className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 font-semibold transition hover:-translate-y-0.5 hover:border-emerald-300/40"
              >
                <Linkedin className="h-4 w-4 text-emerald-200" />
                Connect on LinkedIn
              </a>
            </div>

            <div className="mt-5 flex items-center justify-between rounded-lg border border-white/5 bg-white/5 px-4 py-3 text-xs text-slate-200/80">
              <p className="text-slate-200">You can keep browsing while I review your note.</p>
              <button
                onClick={() => setShowSuccessScreen(false)}
                className="rounded-full bg-white/10 px-3 py-2 text-sm font-semibold text-white transition hover:bg-white/15"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {isResumeOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="surface-panel h-[90vh] w-full max-w-4xl overflow-hidden bg-white p-0 dark:bg-slate-950">
            <div className="flex items-center justify-between border-b border-white/10 bg-white/5 px-4 py-3 text-white">
              <div className="flex items-center gap-2">
                <Eye className="h-4 w-4" />
                <span className="text-sm font-semibold">Resume Viewer</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleDownloadResume}
                  className="flex items-center gap-2 rounded-lg border border-blue-300/40 bg-blue-500/15 px-3 py-2 text-xs font-semibold text-blue-100"
                >
                  <Download className="h-4 w-4" />
                  Download
                </button>
                <button
                  onClick={() => setIsResumeOpen(false)}
                  className="rounded-lg border border-white/10 bg-white/5 p-2 text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <iframe className="h-full w-full" src="/Resume_Mahesh.pdf" title="Mahesh Resume" />
          </div>
        </div>
      ) : null}
    </>
  );
};

export default Contact;