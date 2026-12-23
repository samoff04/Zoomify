import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import {
  ArrowRight, Mic, Video, MessageSquare, PhoneOff, Hand, Captions, BarChart3,
  Sparkles, ShieldCheck, CalendarClock, ListChecks, Users, Gauge, Smile, MonitorUp,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import ThemeToggle from '../components/ui/ThemeToggle.jsx';
import Logo from '../components/ui/Logo.jsx';
import Silhouette from '../components/ui/Silhouette.jsx';

const PEOPLE = [
  { name: 'Ishaan', caption: 'Let\u2019s lock the scope for Friday.' },
  { name: 'Aarav', caption: 'I can take the onboarding flow.' },
  { name: 'Meera', caption: 'Design review is ready to share.' },
  { name: 'You', caption: 'Great, I\u2019ll send notes after.' },
];

const STEPS = [
  { n: '01', title: 'Create your account', desc: 'Sign up with email or Google in a few seconds.' },
  { n: '02', title: 'Start or join a room', desc: 'Open an instant room, schedule one, or paste a room ID.' },
  { n: '03', title: 'Meet, then keep what matters', desc: 'Notes, polls and follow-ups are saved when the call ends.' },
];

const Reveal = ({ children, className = '', delay = 0 }) => (
  <motion.div
    className={className}
    initial={{ opacity: 0, y: 28 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: '-60px' }}
    transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
  >
    {children}
  </motion.div>
);

function Chip({ icon: Icon, tone = 'ember', children, className = '', anim = 'animate-float' }) {
  const tones = {
    ember: 'bg-ember-500/15 text-ember-400',
    iris: 'bg-iris-500/20 text-iris-400',
    moss: 'bg-moss-500/20 text-moss-400',
  };
  return (
    <div data-theme="light" className={`${anim} ${className}`}>
      <div className="dark-glass rounded-2xl px-3.5 py-2.5 flex items-center gap-2.5 shadow-dark">
        <span className={`w-7 h-7 rounded-lg flex items-center justify-center ${tones[tone]}`}><Icon size={14} /></span>
        <span className="text-paper-50 text-xs font-medium whitespace-nowrap">{children}</span>
      </div>
    </div>
  );
}

function HeroStage() {
  const [active, setActive] = useState(0);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 60, damping: 18 });
  const sy = useSpring(my, { stiffness: 60, damping: 18 });
  const rotY = useTransform(sx, [-1, 1], [-5, 5]);
  const rotX = useTransform(sy, [-1, 1], [4, -4]);
  const shiftA = useTransform(sx, [-1, 1], [-14, 14]);
  const shiftB = useTransform(sx, [-1, 1], [18, -18]);
  const ref = useRef(null);

  useEffect(() => {
    const t = setInterval(() => setActive((p) => (p + 1) % PEOPLE.length), 2600);
    return () => clearInterval(t);
  }, []);

  const onMove = (e) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    mx.set(((e.clientX - r.left) / r.width) * 2 - 1);
    my.set(((e.clientY - r.top) / r.height) * 2 - 1);
  };
  const onLeave = () => { mx.set(0); my.set(0); };

  return (
    <div ref={ref} onMouseMove={onMove} onMouseLeave={onLeave} className="relative max-w-5xl mx-auto [perspective:1400px]">
      <div className="aurora-blob absolute -inset-10 -z-10 rounded-full bg-gradient-to-r from-ember-500/30 via-iris-500/20 to-ember-400/20 animate-aurora" />

      <motion.div style={{ rotateY: rotY, rotateX: rotX, transformStyle: 'preserve-3d' }} className="animate-float-slow">
        <div data-theme="light" className="relative rounded-[28px] p-2.5 bg-ink-950 border border-white/10 shadow-lift overflow-hidden">
          <div className="absolute inset-0 pointer-events-none bg-gradient-to-b from-white/[0.07] to-transparent" />
          <div className="relative flex items-center justify-between px-4 py-3">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
              <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
              <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
            </div>
            <p className="text-paper-50/60 text-xs font-medium">Product sync</p>
            <div className="flex items-center gap-2 font-mono text-[11px] text-paper-50 bg-white/[0.07] px-3 py-1 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-ember-400 animate-pulse-soft" /> 12:47
            </div>
          </div>

          <div className="relative grid grid-cols-[1.6fr_1fr] gap-2.5 p-1.5">
            <div className={`relative aspect-[4/3] rounded-[20px] overflow-hidden transition-all duration-500 ${active === 0 ? 'speaking-ring' : 'ring-1 ring-white/[0.06]'}`}>
              <Silhouette tone={0} />
              <span className="absolute bottom-3 left-3 inline-flex items-center gap-2 bg-ink-950/60 backdrop-blur-md rounded-full pl-2.5 pr-3 py-1">
                <span className={`w-1.5 h-1.5 rounded-full ${active === 0 ? 'bg-ember-400 animate-pulse-soft' : 'bg-white/35'}`} />
                <span className="text-paper-50 text-[12px] font-medium">Ishaan</span>
              </span>
            </div>
            <div className="grid grid-rows-3 gap-2.5">
              {[1, 2, 3].map((i) => (
                <div key={i} className={`relative rounded-2xl overflow-hidden transition-all duration-500 ${active === i ? 'speaking-ring' : 'ring-1 ring-white/[0.06]'}`}>
                  <Silhouette tone={i} />
                  <span className="absolute bottom-2 left-2 inline-flex items-center gap-1.5 bg-ink-950/60 backdrop-blur-md rounded-full pl-2 pr-2.5 py-0.5">
                    <span className={`w-1.5 h-1.5 rounded-full ${active === i ? 'bg-ember-400 animate-pulse-soft' : 'bg-white/35'}`} />
                    <span className="text-paper-50 text-[11px] font-medium">{PEOPLE[i].name}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="relative px-1.5 pt-2.5">
            <div className="flex items-center gap-3 bg-white/[0.06] rounded-2xl px-4 py-3">
              <span className="font-mono text-[10px] uppercase tracking-widest text-ember-400">{PEOPLE[active].name}</span>
              <motion.p key={active} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="text-paper-50/85 text-[13px] truncate">
                {PEOPLE[active].caption}
              </motion.p>
            </div>
          </div>

          <div className="relative flex items-center justify-center gap-2.5 py-4">
            {[Mic, Video, MonitorUp, Smile, MessageSquare].map((Icon, i) => (
              <span key={i} className="w-10 h-10 rounded-full bg-white/[0.08] text-paper-50 flex items-center justify-center"><Icon size={16} /></span>
            ))}
            <span className="w-12 h-10 rounded-full bg-ember-500 text-white flex items-center justify-center"><PhoneOff size={16} /></span>
          </div>
        </div>
      </motion.div>

      <motion.div style={{ x: shiftA }} className="hidden md:block absolute -left-10 top-24 z-10">
        <Chip icon={Hand} tone="ember" anim="animate-float-reverse">Meera raised a hand</Chip>
      </motion.div>
      <motion.div style={{ x: shiftB }} className="hidden md:block absolute -right-8 top-40 z-10">
        <Chip icon={BarChart3} tone="iris" anim="animate-float-slow">Poll: ship Friday? 3 of 4 voted</Chip>
      </motion.div>
      <motion.div style={{ x: shiftA }} className="hidden md:block absolute -left-4 bottom-16 z-10">
        <Chip icon={Captions} tone="moss" anim="animate-float">Live captions on</Chip>
      </motion.div>
      <motion.div style={{ x: shiftB }} className="hidden md:block absolute right-6 -bottom-6 z-10">
        <Chip icon={Sparkles} tone="ember" anim="animate-float-reverse">3 action items captured</Chip>
      </motion.div>
    </div>
  );
}

function Bento({ icon: Icon, title, desc, className = '', children, delay = 0 }) {
  return (
    <Reveal delay={delay} className={className}>
      <div className="group relative h-full glass rounded-[28px] p-7 overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-lift hover:border-ink-900/15">
        <div className="absolute -top-20 -right-20 w-56 h-56 rounded-full bg-ember-500/0 group-hover:bg-ember-500/10 blur-3xl transition-all duration-500" />
        <span className="relative w-10 h-10 rounded-xl bg-ink-900 text-paper-50 flex items-center justify-center mb-5"><Icon size={18} /></span>
        <h3 className="relative font-display text-xl font-semibold text-ink-900 mb-2">{title}</h3>
        <p className="relative text-ink-500 text-[15px] leading-relaxed max-w-md">{desc}</p>
        {children}
      </div>
    </Reveal>
  );
}

function AirtimeBars() {
  const rows = [['Ishaan', 42], ['Aarav', 28], ['Meera', 20], ['You', 10]];
  return (
    <div className="relative mt-6 space-y-3">
      {rows.map(([n, v], i) => (
        <div key={n} className="flex items-center gap-3">
          <span className="w-14 text-xs text-ink-500">{n}</span>
          <div className="h-2 flex-1 rounded-full bg-ink-900/[0.07] overflow-hidden">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-ember-500 to-ember-300"
              initial={{ width: 0 }} whileInView={{ width: `${v * 2}%` }} viewport={{ once: true }}
              transition={{ duration: 1, delay: 0.2 + i * 0.1, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
          <span className="w-9 text-right font-mono text-[11px] text-ink-500">{v}%</span>
        </div>
      ))}
    </div>
  );
}

export default function LandingPage() {
  const { isAuthenticated } = useAuth();
  const primaryTo = isAuthenticated ? '/dashboard' : '/register';
  return (
    <div className="relative min-h-screen bg-paper-100 overflow-x-hidden">
      <div className="absolute inset-x-0 top-0 h-[900px] line-grid opacity-70 [mask-image:radial-gradient(70%_60%_at_50%_0%,#000,transparent)] pointer-events-none" />
      <div className="aurora-blob absolute -top-40 left-1/2 -translate-x-1/2 w-[60rem] h-[26rem] rounded-full bg-gradient-to-r from-ember-500/20 via-iris-500/15 to-ember-300/15 animate-aurora pointer-events-none" />

      <header className="fixed top-4 inset-x-0 z-40 px-4">
        <nav className="glass max-w-5xl mx-auto h-14 rounded-full pl-5 pr-2 flex items-center justify-between shadow-soft">
          <Logo size="sm" />
          <div className="hidden md:flex items-center gap-8 text-sm text-ink-600">
            <a href="#features" className="hover:text-ink-900 transition-colors">Features</a>
            <a href="#how" className="hover:text-ink-900 transition-colors">How it works</a>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            {isAuthenticated ? (
              <Link to="/dashboard" className="btn-primary py-2 px-5 text-sm">Dashboard</Link>
            ) : (
              <>
                <Link to="/login" className="hidden sm:inline-flex btn-ghost py-2 px-5 text-sm">Sign in</Link>
                <Link to="/register" className="btn-primary py-2 px-5 text-sm">Get started</Link>
              </>
            )}
          </div>
        </nav>
      </header>

      <section className="relative pt-40 pb-28 px-6">
        <div className="max-w-5xl mx-auto text-center mb-20">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="flex justify-center mb-7">
            <span className="glass inline-flex items-center gap-2 rounded-full pl-2 pr-4 py-1.5 text-[13px] text-ink-600">
              <span className="bg-ember-500 text-white text-[10px] font-semibold uppercase tracking-wider rounded-full px-2 py-0.5">New</span>
              Follow-ups that track themselves
            </span>
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            className="font-display text-[44px] sm:text-6xl lg:text-[84px] leading-[0.98] font-semibold tracking-[-0.045em] text-ink-900 text-balance"
          >
            Meetings that <span className="gradient-text">end with answers</span>.
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15, duration: 0.7 }}
            className="mt-7 text-lg text-ink-500 max-w-xl mx-auto leading-relaxed text-balance"
          >
            Video calls with live captions, polls, hand raising and notes that turn into tracked follow-ups before everyone has left the room.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25, duration: 0.7 }}
            className="mt-10 flex flex-wrap items-center justify-center gap-3"
          >
            <Link to={primaryTo}>
              <button className="btn-accent px-8 py-3.5 text-[15px]">{isAuthenticated ? 'Open dashboard' : 'Start for free'} <ArrowRight size={17} /></button>
            </Link>
            <a href="#features"><button className="btn-ghost px-8 py-3.5 text-[15px]">See what&rsquo;s inside</button></a>
          </motion.div>
        </div>

        <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}>
          <HeroStage />
        </motion.div>
      </section>

      <section id="features" className="relative px-6 py-24">
        <div className="max-w-6xl mx-auto">
          <Reveal className="max-w-2xl mb-14">
            <p className="eyebrow mb-4"><span className="w-1.5 h-1.5 rounded-full bg-ember-500" />Features</p>
            <h2 className="font-display text-4xl md:text-5xl font-semibold tracking-[-0.04em] text-ink-900 text-balance">
              Everything a call needs. Nothing it doesn&rsquo;t.
            </h2>
          </Reveal>

          <div className="grid md:grid-cols-6 gap-4">
            <Bento className="md:col-span-4" icon={Gauge} title="Airtime meter"
              desc="See who is dominating the conversation as it happens, so quieter voices get room.">
              <AirtimeBars />
            </Bento>
            <Bento className="md:col-span-2" icon={ListChecks} title="Follow-ups tracker" delay={0.05}
              desc="Action items from every meeting land on your dashboard with owners and status." />
            <Bento className="md:col-span-2" icon={Captions} title="Live captions" delay={0.05}
              desc="Real-time captions and a searchable transcript for every call." />
            <Bento className="md:col-span-2" icon={BarChart3} title="Polls" delay={0.1}
              desc="Ask the room a question and watch results update live." />
            <Bento className="md:col-span-2" icon={Hand} title="Raise hand and reactions" delay={0.15}
              desc="Speak up without interrupting. Reactions float across the stage." />
            <Bento className="md:col-span-3" icon={ShieldCheck} title="Host controls" delay={0.05}
              desc="Waiting room, room lock, mute everyone, remove a participant, or end the meeting for all." />
            <Bento className="md:col-span-3" icon={CalendarClock} title="Scheduling" delay={0.1}
              desc="Plan meetings ahead and add them to any calendar with a one-click .ics file." />
            <Bento className="md:col-span-6" icon={Users} title="Join from anywhere" delay={0.05}
              desc="Guests join with a link, no account required. No camera or mic? Join and listen anyway." />
          </div>
        </div>
      </section>

      <section id="how" className="relative px-6 py-24">
        <div className="max-w-6xl mx-auto">
          <Reveal className="max-w-2xl mb-14">
            <p className="eyebrow mb-4"><span className="w-1.5 h-1.5 rounded-full bg-ember-500" />How it works</p>
            <h2 className="font-display text-4xl md:text-5xl font-semibold tracking-[-0.04em] text-ink-900 text-balance">From invite to follow-up in three steps.</h2>
          </Reveal>
          <div className="grid md:grid-cols-3 gap-4">
            {STEPS.map((s, i) => (
              <Reveal key={s.n} delay={i * 0.08}>
                <div className="glass rounded-[28px] p-7 h-full">
                  <p className="font-mono text-sm text-ember-500 mb-10">{s.n}</p>
                  <h3 className="font-display text-xl font-semibold text-ink-900 mb-2">{s.title}</h3>
                  <p className="text-ink-500 text-[15px] leading-relaxed">{s.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="relative px-6 py-24">
        <Reveal className="max-w-5xl mx-auto">
          <div data-theme="light" className="relative rounded-[36px] overflow-hidden bg-ink-950 px-8 py-20 text-center">
            <div className="absolute inset-0 line-grid opacity-30 [mask-image:radial-gradient(60%_80%_at_50%_50%,#000,transparent)]" />
            <div className="aurora-blob absolute -top-24 left-1/4 w-96 h-96 rounded-full bg-ember-500/40 animate-aurora" />
            <div className="aurora-blob absolute -bottom-28 right-1/4 w-96 h-96 rounded-full bg-iris-500/30 animate-aurora [animation-delay:-9s]" />
            <div className="relative">
              <h2 className="font-display text-4xl md:text-6xl font-semibold tracking-[-0.04em] text-paper-50 mb-5 text-balance">Ready for a better meeting?</h2>
              <p className="text-paper-50/60 mb-9 max-w-md mx-auto">Create a free account and start your first room in under a minute.</p>
              <Link to={primaryTo}>
                <button className="btn-accent px-8 py-3.5 text-[15px]">{isAuthenticated ? 'Go to dashboard' : 'Create free account'} <ArrowRight size={17} /></button>
              </Link>
            </div>
          </div>
        </Reveal>
      </section>

      <footer className="relative px-6 py-10 border-t border-ink-900/10">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <Logo size="sm" />
          <p className="text-ink-400 text-sm">&copy; {new Date().getFullYear()} Zoomify</p>
        </div>
      </footer>
    </div>
  );
}
