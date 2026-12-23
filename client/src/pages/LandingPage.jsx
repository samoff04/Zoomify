import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import ThemeToggle from '../components/ui/ThemeToggle.jsx';
import { motion } from 'framer-motion';
import { ArrowRight, Mic, Video, MessageSquare, Smile, Sparkles, PhoneOff, Check } from 'lucide-react';
import Logo from '../components/ui/Logo.jsx';
import Silhouette from '../components/ui/Silhouette.jsx';

const PEOPLE = [
  { name: 'Ishaan', caption: 'Let\u2019s lock the scope for Friday.' },
  { name: 'Aarav',  caption: 'I can take the onboarding flow.' },
  { name: 'Meera',  caption: 'Design review is ready to share.' },
  { name: 'You',    caption: 'Great, I\u2019ll send notes after.' },
];

const STEPS = [
  { n: '1', title: 'Create an account', desc: 'Sign up with your email. It takes a few seconds.' },
  { n: '2', title: 'Start or join a room', desc: 'Spin up an instant meeting or paste a room ID.' },
  { n: '3', title: 'Meet, then keep what matters', desc: 'React, focus, and turn the call into notes.' },
];

function MeetingMock() {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setActive((p) => (p + 1) % PEOPLE.length), 2600);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="relative">
      <div className="absolute -inset-x-6 -bottom-10 h-24 bg-ink-900/20 blur-3xl rounded-full" />

      <div data-theme="light" className="relative bg-ink-950 rounded-[32px] p-3 shadow-lift grain-dark overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
            <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
            <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
          </div>
          <p className="text-paper-50/60 text-xs">Product sync</p>
          <div className="flex items-center gap-2 font-mono text-[11px] text-paper-50 bg-white/[0.07] px-3 py-1 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-ember-400 animate-pulse-soft" /> 12:47
          </div>
        </div>

        <div className="grid grid-cols-[1.5fr_1fr] gap-2.5 p-1.5">
          <div className={`relative aspect-[4/3] rounded-[22px] overflow-hidden transition-all duration-500 ${active === 0 ? 'speaking-ring' : 'ring-1 ring-white/[0.06]'}`}>
            <Silhouette tone={0} />
            <span className="absolute bottom-3 left-3 inline-flex items-center gap-2 bg-ink-950/60 backdrop-blur-md rounded-full pl-2.5 pr-3 py-1">
              <span className={`w-1.5 h-1.5 rounded-full ${active === 0 ? 'bg-ember-400 animate-pulse-soft' : 'bg-white/35'}`} />
              <span className="text-paper-50 text-[12px] font-medium">Ishaan</span>
            </span>
          </div>
          <div className="grid grid-rows-3 gap-2.5">
            {[1, 2, 3].map((i) => (
              <div key={i} className={`relative rounded-[18px] overflow-hidden transition-all duration-500 ${active === i ? 'speaking-ring' : 'ring-1 ring-white/[0.06]'}`}>
                <Silhouette tone={i} />
                <span className="absolute bottom-2 left-2 inline-flex items-center gap-1.5 bg-ink-950/60 backdrop-blur-md rounded-full pl-2 pr-2.5 py-0.5">
                  <span className={`w-1.5 h-1.5 rounded-full ${active === i ? 'bg-ember-400 animate-pulse-soft' : 'bg-white/35'}`} />
                  <span className="text-paper-50 text-[11px] font-medium">{PEOPLE[i].name}</span>
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="px-3 pt-2.5">
          <div className="flex items-center gap-3 bg-white/[0.06] rounded-2xl px-4 py-3">
            <span className="font-mono text-[10px] uppercase tracking-widest text-ember-400">{PEOPLE[active].name}</span>
            <motion.p
              key={active}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-paper-50/85 text-[13px]"
            >
              {PEOPLE[active].caption}
            </motion.p>
          </div>
        </div>

        <div className="flex justify-center py-4">
          <div className="flex items-center gap-1.5 p-1.5 rounded-full bg-white/[0.06]">
            {[Mic, Video, MessageSquare, Smile, Sparkles].map((Icon, i) => (
              <span key={i} className={`w-10 h-10 rounded-full flex items-center justify-center ${i === 4 ? 'bg-paper-50 text-ink-900' : 'bg-white/[0.07] text-paper-50'}`}>
                <Icon size={16} />
              </span>
            ))}
            <span className="w-14 h-10 rounded-full bg-ember-500 flex items-center justify-center text-white">
              <PhoneOff size={16} />
            </span>
          </div>
        </div>
      </div>

      <motion.div
        animate={{ y: [0, -8, 0] }}
        transition={{ repeat: Infinity, duration: 5, ease: 'easeInOut' }}
        className="absolute -right-4 lg:-right-10 top-24 w-[220px] bg-paper-50 text-ink-900 rounded-3xl p-5 shadow-lift hidden md:block"
      >
        <p className="eyebrow mb-3 !text-ember-600">Action items</p>
        {['Lock Friday scope', 'Share design review', 'Send notes to team'].map((t, i) => (
          <div key={t} className="flex items-center gap-2.5 py-1.5 text-[13px]">
            <span className={`w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0 ${i === 0 ? 'bg-ember-500' : 'border border-ink-900/25'}`}>
              {i === 0 && <Check size={10} className="text-white" strokeWidth={3} />}
            </span>
            <span className={i === 0 ? 'text-ink-400 line-through' : ''}>{t}</span>
          </div>
        ))}
      </motion.div>

      <motion.div
        animate={{ y: [0, 10, 0] }}
        transition={{ repeat: Infinity, duration: 4.4, ease: 'easeInOut', delay: 0.6 }}
        className="absolute -left-3 lg:-left-8 top-28 bg-paper-50 rounded-full pl-3 pr-4 py-2 shadow-lift hidden md:flex items-center gap-2"
      >
        <span className="text-xl">🎉</span>
        <span className="text-[12px] font-medium text-ink-900">Meera reacted</span>
      </motion.div>
    </div>
  );
}

function NotesDemo() {
  return (
    <div className="bg-paper-50 border border-ink-900/10 rounded-[28px] p-7 shadow-soft h-full">
      <p className="eyebrow mb-4">Meeting notes</p>
      <p className="font-display text-3xl leading-tight text-ink-900 mb-5">Product sync, summarised.</p>
      <div className="space-y-3 mb-6">
        {[92, 78, 86, 54].map((w, i) => (
          <div key={i} className="h-2 rounded-full bg-ink-900/[0.08]" style={{ width: `${w}%` }} />
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {['Decisions', 'Action items', 'Next steps'].map((t) => (
          <span key={t} className="text-[12px] px-3 py-1.5 rounded-full border border-ink-900/15 text-ink-600">{t}</span>
        ))}
      </div>
    </div>
  );
}

function ReactionsDemo() {
  const list = ['🔥', '🎉', '👏', '🚀', '❤️'];
  return (
    <div data-theme="light" className="relative bg-ink-900 rounded-[28px] h-full min-h-[280px] overflow-hidden grain-dark">
      <div className="absolute inset-0 dot-grid-dark" />
      {list.map((e, i) => (
        <motion.span
          key={e}
          className="absolute bottom-6 text-4xl"
          style={{ left: `${12 + i * 17}%` }}
          animate={{ y: [0, -170], opacity: [0, 1, 0], scale: [0.6, 1.2, 1] }}
          transition={{ repeat: Infinity, duration: 3.2, delay: i * 0.55, ease: 'easeOut' }}
        >
          {e}
        </motion.span>
      ))}
      <div className="absolute bottom-5 left-1/2 -translate-x-1/2 flex gap-1 p-1.5 rounded-full bg-white/[0.08]">
        {list.map((e) => (
          <span key={e} className="w-9 h-9 flex items-center justify-center text-lg">{e}</span>
        ))}
      </div>
    </div>
  );
}

function FocusDemo() {
  return (
    <div data-theme="light" className="relative bg-ink-900 rounded-[28px] h-full min-h-[280px] overflow-hidden p-5 grain-dark">
      <div className="grid grid-cols-3 gap-3 items-center">
        <div className="relative aspect-[3/4] rounded-2xl overflow-hidden blur-[3px] opacity-40"><Silhouette tone={1} /></div>
        <div className="relative aspect-[3/4] rounded-2xl overflow-hidden speaking-ring scale-[1.06]"><Silhouette tone={0} />
          <span className="absolute bottom-2 left-2 inline-flex items-center gap-1.5 bg-ink-950/60 backdrop-blur-md rounded-full pl-2 pr-2.5 py-0.5">
            <span className="w-1.5 h-1.5 rounded-full bg-ember-400 animate-pulse-soft" />
            <span className="text-paper-50 text-[11px] font-medium">Speaking</span>
          </span>
        </div>
        <div className="relative aspect-[3/4] rounded-2xl overflow-hidden blur-[3px] opacity-40"><Silhouette tone={3} /></div>
      </div>
    </div>
  );
}

const FEATURES = [
  {
    n: '01', title: 'Notes that write themselves.',
    desc: 'When the call ends, get a clean summary with decisions and action items. Copy it, download it, send it on.',
    demo: <NotesDemo />,
  },
  {
    n: '02', title: 'Reactions that feel human.',
    desc: 'Float a quick emoji across everyone\u2019s screen instead of interrupting. Applause without the unmute.',
    demo: <ReactionsDemo />,
  },
  {
    n: '03', title: 'Focus when it matters.',
    desc: 'Fade everyone else out and keep the person speaking sharp. One click to turn it on, one to turn it off.',
    demo: <FocusDemo />,
  },
];

export default function LandingPage() {
  const { isAuthenticated } = useAuth();
  return (
    <div className="relative min-h-screen bg-paper-100 overflow-x-hidden grain">
      <div className="absolute inset-x-0 top-0 h-[900px] dot-grid opacity-70 [mask-image:radial-gradient(70%_60%_at_50%_0%,#000,transparent)] pointer-events-none" />

      <nav className="relative z-20">
        <div className="flex items-center justify-between px-6 h-[84px] max-w-6xl mx-auto">
          <Logo size="md" />
          <div className="hidden md:flex items-center gap-9 text-sm text-ink-600">
            <a href="#features" className="hover:text-ink-900 transition-colors">Features</a>
            <a href="#how" className="hover:text-ink-900 transition-colors">How it works</a>
          </div>
          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            {isAuthenticated ? (
              <Link to="/dashboard" className="btn-primary py-2 px-5 text-sm">Dashboard</Link>
            ) : (
              <>
                <Link to="/login" className="btn-ghost py-2 px-5 text-sm">Sign in</Link>
                <Link to="/register" className="btn-primary py-2 px-5 text-sm">Get started</Link>
              </>
            )}
          </div>
        </div>
      </nav>

      <section className="relative max-w-6xl mx-auto px-6 pt-12 md:pt-20 pb-24">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          className="max-w-4xl mx-auto text-center"
        >
          <div className="inline-flex items-center gap-2 border border-ink-900/15 rounded-full pl-2 pr-4 py-1.5 mb-9 bg-paper-50/60">
            <span className="w-5 h-5 rounded-full bg-ember-500 flex items-center justify-center"><Sparkles size={11} className="text-white" /></span>
            <span className="text-[13px] text-ink-700">Notes, reactions and focus, built in</span>
          </div>

          <h1 className="font-display text-[56px] sm:text-7xl md:text-[104px] leading-[0.94] tracking-tight text-ink-900 mb-8">
            Meetings, <em className="text-ember-500">minus</em><br className="hidden sm:block" /> the noise.
          </h1>

          <p className="text-ink-500 text-lg md:text-xl max-w-xl mx-auto mb-10 leading-relaxed">
            Zoomify is video calling designed to stay out of your way, and to keep what matters once the call is over.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link to={isAuthenticated ? '/dashboard' : '/register'}>
              <motion.button whileTap={{ scale: 0.97 }} className="btn-accent text-[15px] px-8 py-3.5 w-full sm:w-auto">
                {isAuthenticated ? 'Open dashboard' : 'Start for free'} <ArrowRight size={17} />
              </motion.button>
            </Link>
            <Link to={isAuthenticated ? '/dashboard' : '/login'}>
              <motion.button whileTap={{ scale: 0.97 }} className="btn-ghost text-[15px] px-8 py-3.5 w-full sm:w-auto">
                Join a meeting
              </motion.button>
            </Link>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.9 }}
          className="mt-20 max-w-4xl mx-auto"
        >
          <MeetingMock />
        </motion.div>
      </section>

      <section id="features" data-theme="light" className="relative bg-ink-950 text-paper-50 grain-dark">
        <div className="max-w-6xl mx-auto px-6 py-28">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="max-w-3xl mb-20"
          >
            <p className="eyebrow !text-ember-400 mb-5">What’s inside</p>
            <h2 className="font-display text-5xl md:text-7xl leading-[0.98] tracking-tight">
              Three small ideas that make calls <em className="text-ember-400">better.</em>
            </h2>
          </motion.div>

          <div className="space-y-24">
            {FEATURES.map((f, i) => (
              <motion.div
                key={f.n}
                initial={{ opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-80px' }}
                className={`grid md:grid-cols-2 gap-10 md:gap-16 items-center ${i % 2 ? 'md:[&>*:first-child]:order-2' : ''}`}
              >
                <div>
                  <p className="font-mono text-xs text-ember-400 mb-5">{f.n}</p>
                  <h3 className="font-display text-4xl md:text-6xl leading-[1] tracking-tight mb-5">{f.title}</h3>
                  <p className="text-paper-50/55 text-lg leading-relaxed max-w-md">{f.desc}</p>
                </div>
                <div className="min-h-[280px]">{f.demo}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section id="how" className="relative max-w-6xl mx-auto px-6 py-28">
        <div className="grid md:grid-cols-[1fr_1.4fr] gap-14">
          <div>
            <p className="eyebrow mb-5">How it works</p>
            <h2 className="font-display text-5xl md:text-6xl leading-[0.98] tracking-tight text-ink-900">
              From sign-up to live in a minute.
            </h2>
          </div>
          <div>
            {STEPS.map((s, i) => (
              <motion.div
                key={s.n}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="flex gap-8 items-start py-7 border-t border-ink-900/15 last:border-b"
              >
                <span className="font-display text-6xl leading-none text-ember-500 w-12">{s.n}</span>
                <div>
                  <p className="font-display text-3xl text-ink-900 mb-1.5">{s.title}</p>
                  <p className="text-ink-500">{s.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="relative max-w-6xl mx-auto px-6 pb-28">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="relative overflow-hidden rounded-[40px] bg-ember-500 px-8 py-24 text-center grain"
        >
          <div className="absolute -left-20 -bottom-24 w-80 h-80 rounded-full border border-white/25" />
          <div className="absolute -right-16 -top-20 w-72 h-72 rounded-full border border-white/25" />
          <div className="relative">
            <h2 className="font-display text-5xl md:text-[88px] leading-[0.96] tracking-tight text-white mb-6">
              Your next meeting,<br /><em>quieter.</em>
            </h2>
            <p className="text-white/80 mb-10 max-w-md mx-auto text-lg">Create a free account and start your first call in seconds.</p>
            <Link to={isAuthenticated ? '/dashboard' : '/register'}>
              <motion.button whileTap={{ scale: 0.97 }} data-theme="light" className="inline-flex items-center gap-2 bg-ink-900 hover:bg-ink-700 text-paper-50 font-medium text-[15px] px-9 py-4 rounded-full transition-colors">
                {isAuthenticated ? 'Go to dashboard' : 'Create free account'} <ArrowRight size={17} />
              </motion.button>
            </Link>
          </div>
        </motion.div>
      </section>

      <footer className="relative border-t border-ink-900/10">
        <div className="max-w-6xl mx-auto px-6 py-9 flex flex-col sm:flex-row items-center justify-between gap-4">
          <Logo size="sm" />
          <p className="text-ink-400 text-sm">© {new Date().getFullYear()} Zoomify</p>
        </div>
      </footer>
    </div>
  );
}
