import React from 'react';
import { motion } from 'framer-motion';
import { Hand, Captions, Sparkles } from 'lucide-react';
import Logo from './Logo.jsx';
import Silhouette from './Silhouette.jsx';

export default function AuthAside() {
  return (
    <aside data-theme="light" className="relative hidden lg:flex flex-col justify-between overflow-hidden p-12 bg-ink-950">
      <div className="absolute inset-0 line-grid opacity-[0.35] [mask-image:radial-gradient(80%_70%_at_60%_40%,#000,transparent)]" />
      <div className="aurora-blob absolute -top-32 -right-24 w-[34rem] h-[34rem] rounded-full bg-ember-500/35 animate-aurora" />
      <div className="aurora-blob absolute -bottom-40 -left-24 w-[30rem] h-[30rem] rounded-full bg-iris-500/25 animate-aurora [animation-delay:-8s]" />

      <div className="relative"><Logo size="md" tone="dark" /></div>

      <div className="relative flex-1 flex items-center justify-center my-10">
        <div className="relative w-[22rem] h-[24rem]">
          <div className="absolute inset-x-0 top-6 animate-float">
            <div className="rounded-[28px] p-2.5 bg-white/[0.06] backdrop-blur-xl border border-white/10 shadow-dark">
              <div className="grid grid-cols-2 gap-2">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className={`relative aspect-[4/5] rounded-2xl overflow-hidden ${i === 1 ? 'speaking-ring' : 'ring-1 ring-white/10'}`}>
                    <Silhouette tone={i} />
                  </div>
                ))}
              </div>
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 }}
            className="absolute -left-10 top-0 animate-float-reverse"
          >
            <div className="dark-glass rounded-2xl px-3.5 py-2.5 flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-lg bg-ember-500/20 text-ember-400 flex items-center justify-center"><Hand size={14} /></span>
              <span className="text-paper-50 text-xs font-medium">Meera raised a hand</span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.7 }}
            className="absolute -right-8 top-40 animate-float-slow"
          >
            <div className="dark-glass rounded-2xl px-3.5 py-2.5 flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-lg bg-iris-500/20 text-iris-400 flex items-center justify-center"><Sparkles size={14} /></span>
              <span className="text-paper-50 text-xs font-medium">3 action items captured</span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9 }}
            className="absolute left-4 right-4 -bottom-2 animate-float"
          >
            <div className="dark-glass rounded-2xl px-4 py-3 flex items-center gap-3">
              <Captions size={14} className="text-ember-400 flex-shrink-0" />
              <p className="text-paper-50/85 text-xs truncate">Let&rsquo;s lock the scope for Friday.</p>
            </div>
          </motion.div>
        </div>
      </div>

      <div className="relative max-w-md">
        <h2 className="font-display text-[40px] leading-[1.05] font-semibold tracking-[-0.035em] text-paper-50">
          Meetings that <span className="gradient-text">end with answers</span>.
        </h2>
        <p className="text-paper-50/55 mt-4 leading-relaxed text-[15px]">
          Live captions, polls and automatic follow-ups, built into every call.
        </p>
      </div>
    </aside>
  );
}
