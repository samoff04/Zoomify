import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Video, Sparkles, Smile, Eye, ArrowRight, Shield, Zap, Users } from 'lucide-react';
import Logo from '../components/ui/Logo.jsx';

const FEATURES = [
  { icon: Sparkles, title: 'AI Meeting Notes', desc: 'Automatically generate summaries, key decisions, and action items after every call.' },
  { icon: Smile,    title: 'Reaction Burst',   desc: 'Send floating emoji reactions that burst across the screen with physics animations.' },
  { icon: Eye,      title: 'Focus Mode',       desc: 'Cinematic spotlight on the active speaker — blur everything else for deep focus.' },
];

const PERKS = [
  { icon: Shield, label: 'End-to-end encrypted' },
  { icon: Zap,    label: 'Sub-100ms latency' },
  { icon: Users,  label: 'Up to 10 participants' },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-dark-900 bg-mesh overflow-x-hidden">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-4 max-w-6xl mx-auto">
        <Logo size="md" />
        <div className="flex gap-3">
          <Link to="/login"    className="btn-ghost py-2 px-4 text-sm">Sign in</Link>
          <Link to="/register" className="btn-primary py-2 px-4 text-sm">Get started free</Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-5xl mx-auto px-6 pt-20 pb-28 text-center">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
        >
          <div className="inline-flex items-center gap-2 glass rounded-full px-4 py-2 mb-8 text-sm text-brand-300 border border-brand-500/20">
            <Sparkles size={14} /> AI-powered meetings are here
          </div>

          <h1 className="font-display text-6xl md:text-7xl font-bold text-white leading-tight mb-6">
            Meet smarter,<br />
            <span className="text-gradient">not harder</span>
          </h1>

          <p className="text-white/50 text-xl max-w-2xl mx-auto mb-10 leading-relaxed">
            Zoomify brings AI notes, expressive reactions, and cinematic focus mode to every video meeting. Built for teams that value deep work.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/register">
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                className="btn-primary flex items-center gap-2 text-base"
              >
                Start for free <ArrowRight size={18} />
              </motion.button>
            </Link>
            <Link to="/login">
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                className="btn-ghost flex items-center gap-2 text-base"
              >
                <Video size={18} /> Join a meeting
              </motion.button>
            </Link>
          </div>
        </motion.div>

        {/* Mock preview */}
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.8 }}
          className="mt-20 relative"
        >
          <div className="glass rounded-3xl p-4 border border-white/10 max-w-3xl mx-auto">
            <div className="bg-dark-800 rounded-2xl p-6 grid grid-cols-2 gap-3 min-h-48">
              {['I', 'AM', 'ZOOMIFY', 'You'].map((name, i) => (
                <div key={name} className={`rounded-xl flex items-center justify-center
                  ${i === 3 ? 'bg-brand-900/40 ring-2 ring-brand-500/50' : 'bg-dark-600'}`}>
                  <div className="text-center py-6">
                    <div className="avatar w-12 h-12 mx-auto mb-2 text-lg">
                      {name.split(' ').map(n => n[0]).join('')}
                    </div>
                    <p className="text-white/70 text-xs">{name}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Floating badges */}
          <motion.div
            animate={{ y: [0, -6, 0] }}
            transition={{ repeat: Infinity, duration: 3, ease: 'easeInOut' }}
            className="absolute -top-4 -right-4 glass rounded-xl px-3 py-2 text-sm border border-white/10 hidden md:block"
          >
            <span className="text-2xl">🎉</span>
            <span className="text-white/70 ml-2 text-xs">Reaction burst!</span>
          </motion.div>
          <motion.div
            animate={{ y: [0, 8, 0] }}
            transition={{ repeat: Infinity, duration: 4, ease: 'easeInOut', delay: 1 }}
            className="absolute -bottom-4 -left-4 glass rounded-xl px-3 py-2 border border-white/10 hidden md:flex items-center gap-2"
          >
            <Sparkles size={14} className="text-brand-400" />
            <span className="text-white/70 text-xs">AI notes ready</span>
          </motion.div>
        </motion.div>
      </section>

      {/* Features */}
      <section className="max-w-5xl mx-auto px-6 py-20">
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="text-center mb-14"
        >
          <h2 className="font-display text-4xl font-bold text-white mb-4">
            More than Video Calls — <span className="text-gradient">Features that matter</span>
          </h2>
          <p className="text-white/40 text-lg">Built different. Thoughtfully.</p>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-6">
          {FEATURES.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.15 }}
              className="card hover:bg-white/8 transition-colors group"
            >
              <div className="w-12 h-12 bg-brand-600/20 rounded-xl flex items-center justify-center mb-4 group-hover:bg-brand-600/30 transition-colors">
                <f.icon size={22} className="text-brand-400" />
              </div>
              <h3 className="font-semibold text-white text-lg mb-2">{f.title}</h3>
              <p className="text-white/50 text-sm leading-relaxed">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Perks */}
      <section className="max-w-3xl mx-auto px-6 py-16 text-center">
        <div className="flex flex-wrap justify-center gap-6">
          {PERKS.map((p) => (
            <div key={p.label} className="flex items-center gap-2 text-white/50 text-sm">
              <p.icon size={16} className="text-brand-400" /> {p.label}
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-3xl mx-auto px-6 py-20 text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          className="glass rounded-3xl p-12 border border-brand-500/20"
        >
          <h2 className="font-display text-4xl font-bold text-white mb-4">
            Ready to meet smarter?
          </h2>
          <p className="text-white/50 mb-8">Join thousands of teams already using Zoomify.</p>
          <Link to="/register">
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className="btn-primary text-base px-10"
            >
              Create free account
            </motion.button>
          </Link>
        </motion.div>
      </section>

      <footer className="text-center py-8 text-white/20 text-sm border-t border-white/5">
        © {new Date().getFullYear()} Zoomify. Meet Beyond Limits.
      </footer>
    </div>
  );
}