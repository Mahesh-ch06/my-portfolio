import { useRef, useState } from 'react';
import { Bot, MessageCircle, Send, User, X } from 'lucide-react';
// @ts-ignore
import maheshInfo from '../data/portfolioData';

type Sender = 'bot' | 'user';

type ChatMessage = {
  id: number;
  text: string;
  sender: Sender;
  timestamp: string;
  html?: boolean;
};

const quickPrompts = ['Projects', 'Skills', 'Contact', 'Education', 'Experience'];

const Chatbot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [inputMessage, setInputMessage] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 1,
      text: "Hi! I'm Mahesh's assistant. Ask about projects, skills, or contact info.",
      sender: 'bot',
      timestamp: new Date().toISOString(),
      html: false
    }
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const formatTime = (timestamp: string) =>
    new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const getBotResponse = (userMessage: string) => {
    const message = userMessage.toLowerCase();

    if (/^(hi|hello|hey|hii)\b/.test(message)) {
      return "Hello! How can I help you learn about Mahesh?";
    }

    if (message.includes('campusconnect') || message.includes('campus connect')) {
      const project = maheshInfo.projects.find((p: any) => p.name.toLowerCase().includes('campusconnect'));
      if (project) {
        return `<strong>CampusConnect</strong><br>${project.description}<br><br><strong>Tech:</strong> ${project.tech.join(', ')}<br><strong>Status:</strong> ${project.status}`;
      }
    }

    if (message.includes('project') || message.includes('work')) {
      return maheshInfo.projects.map((p: any) => `<strong>${p.name}</strong> — ${p.tagline}`).join('<br><br>');
    }

    if (message.includes('skill') || message.includes('tech')) {
      return `<strong>Languages:</strong> ${maheshInfo.skills.languages.join(', ')}<br><strong>Frameworks:</strong> ${maheshInfo.skills.frameworks.join(', ')}<br><strong>Tools:</strong> ${maheshInfo.skills.tools.join(', ')}`;
    }

    if (message.includes('contact') || message.includes('reach') || message.includes('email')) {
      return `📧 <a href="mailto:${maheshInfo.profile.email}" class="text-indigo-400 underline">${maheshInfo.profile.email}</a><br>🔗 <a href="${maheshInfo.profile.linkedin}" target="_blank" class="text-indigo-400 underline">LinkedIn</a><br>💻 <a href="${maheshInfo.profile.github}" target="_blank" class="text-indigo-400 underline">GitHub</a>`;
    }

    if (message.includes('education') || message.includes('study') || message.includes('university')) {
      return `<strong>${maheshInfo.education.degree}</strong><br>${maheshInfo.education.university}<br>CGPA: ${maheshInfo.education.gpa}`;
    }

    if (message.includes('experience') || message.includes('leadership')) {
      return maheshInfo.experience.map((e: any) => `<strong>${e.title}</strong> at ${e.organization}`).join('<br><br>');
    }

    if (message.includes('hackathon') || message.includes('achievement')) {
      return maheshInfo.hackathons.map((h: any) => `<strong>${h.event}</strong> — ${h.placement}`).join('<br><br>');
    }

    return "I can help with: projects, skills, contact, education, or experience.";
  };

  const enqueueBotResponse = (text: string) => {
    setIsTyping(true);
    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        { id: Date.now(), text, sender: 'bot', timestamp: new Date().toISOString(), html: true }
      ]);
      setIsTyping(false);
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 600);
  };

  const handleSend = () => {
    const trimmed = inputMessage.trim();
    if (!trimmed) return;
    setMessages((prev) => [...prev, { id: Date.now(), text: trimmed, sender: 'user', timestamp: new Date().toISOString() }]);
    setInputMessage('');
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    enqueueBotResponse(getBotResponse(trimmed));
  };

  const handlePrompt = (prompt: string) => {
    setMessages((prev) => [...prev, { id: Date.now(), text: prompt, sender: 'user', timestamp: new Date().toISOString() }]);
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    enqueueBotResponse(getBotResponse(prompt));
  };

  return (
    <>
      {/* Floating Action Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-4 right-4 z-50 inline-flex h-12 items-center justify-center gap-2 rounded-full bg-gradient-to-br from-black via-neutral-800 to-black px-4 text-white shadow-lg shadow-black/40 ring-1 ring-white/10 transition-transform hover:scale-105 active:scale-95 sm:bottom-6 sm:right-6"
        aria-label="Toggle chat"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        {isOpen ? <X className="h-5 w-5" /> : <MessageCircle className="h-5 w-5" />}
        <span className="hidden text-sm font-semibold leading-none sm:inline">Ask Mahesh</span>
      </button>

      {/* Backdrop + Chat Panel */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-end sm:justify-end sm:bg-transparent sm:backdrop-blur-none sm:p-6"
          onClick={() => setIsOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex h-[85vh] w-full flex-col overflow-hidden rounded-t-3xl border-t border-white/10 bg-gradient-to-br from-neutral-950 via-black to-neutral-900 shadow-2xl shadow-black/60 sm:h-[560px] sm:max-w-[420px] sm:rounded-3xl sm:border"
            style={{ paddingBottom: 'env(safe-area-inset-bottom, 12px)' }}
          >
          {/* Mobile drag handle */}
            <div className="absolute left-1/2 top-2 h-1 w-10 -translate-x-1/2 rounded-full bg-white/30 sm:hidden" aria-hidden />

            {/* Header */}
            <div className="flex items-center gap-3 border-b border-white/10 bg-gradient-to-r from-black via-neutral-900 to-black px-4 py-3 pt-5 sm:pt-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 shadow-inner shadow-white/10">
                <Bot className="h-5 w-5 text-white" />
              </span>
              <div className="flex-1 leading-tight">
                <p className="text-[11px] uppercase tracking-[0.25em] text-white/70">AI Desk</p>
                <p className="text-sm font-semibold text-white">Mahesh's Assistant</p>
                <p className="text-[11px] text-emerald-200/90">Live • Portfolio aware</p>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="rounded-full p-1.5 text-white/80 transition hover:bg-white/15 hover:text-white"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

          {/* Quick Prompts */}
          <div className="flex gap-2 overflow-x-auto border-b border-white/5 bg-white/5 px-3 py-2">
            {quickPrompts.map((p) => (
              <button
                key={p}
                onClick={() => handlePrompt(p)}
                className="whitespace-nowrap rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/90 transition hover:bg-white/20 hover:text-white"
              >
                {p}
              </button>
            ))}
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-black/70 px-3 py-3">
            {messages.map((msg) => (
              <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`flex max-w-[88%] items-end gap-2 ${msg.sender === 'user' ? 'flex-row-reverse' : ''}`}>
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                      msg.sender === 'user' ? 'bg-white text-black' : 'bg-white/10 text-white'
                    }`}
                  >
                    {msg.sender === 'user' ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4 text-white" />}
                  </span>
                  <div
                    className={`rounded-2xl px-3 py-2 text-sm leading-relaxed ${
                      msg.sender === 'user'
                        ? 'rounded-br-sm bg-white text-black shadow-lg shadow-white/20'
                        : 'rounded-bl-sm bg-white/8 text-white/90 backdrop-blur-md'
                    }`}
                  >
                    {msg.html ? <div dangerouslySetInnerHTML={{ __html: msg.text }} /> : <span>{msg.text}</span>}
                    <p className={`mt-1 text-[10px] ${msg.sender === 'user' ? 'text-black/60' : 'text-white/50'}`}>
                      {formatTime(msg.timestamp)}
                    </p>
                  </div>
                </div>
              </div>
            ))}

            {isTyping && (
              <div className="flex justify-start">
                <div className="flex items-end gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10">
                    <Bot className="h-4 w-4 text-white" />
                  </span>
                  <div className="rounded-2xl rounded-bl-sm bg-white/10 px-3 py-2">
                    <div className="flex gap-1">
                      <span className="h-2 w-2 animate-bounce rounded-full bg-white/60" />
                      <span className="h-2 w-2 animate-bounce rounded-full bg-white/60" style={{ animationDelay: '0.15s' }} />
                      <span className="h-2 w-2 animate-bounce rounded-full bg-white/60" style={{ animationDelay: '0.3s' }} />
                    </div>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="border-t border-white/10 bg-black/80 px-3 py-3 sm:px-4">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder="Ask about projects, skills, or contact..."
                className="flex-1 rounded-full border border-white/10 bg-white/5 px-4 py-2.5 text-base text-white placeholder:text-white/40 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 sm:py-2 sm:text-sm"
                style={{ fontSize: '16px' }}
              />
              <button
                onClick={handleSend}
                disabled={!inputMessage.trim()}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 text-white transition hover:opacity-90 disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-2 flex gap-2 overflow-x-auto">
              {quickPrompts.slice(0, 3).map((p) => (
                <button
                  key={p}
                  onClick={() => handlePrompt(p)}
                  className="whitespace-nowrap rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold text-white/90 transition hover:border-white/30 hover:bg-white/10"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
          </div>
          </div>
        )}
      </>
    );
  };

export default Chatbot;
