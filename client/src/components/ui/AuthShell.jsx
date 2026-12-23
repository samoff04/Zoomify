import React from 'react';
import { motion } from 'framer-motion';
import Logo from './Logo.jsx';
import ThemeToggle from './ThemeToggle.jsx';
import AuthAside from './AuthAside.jsx';

export default function AuthShell({ eyebrow, title, subtitle, children, footer }) {
  return (
    <div className="min-h-screen bg-paper-100 grid lg:grid-cols-[1fr_1.1fr]">
      <AuthAside />
      <div className="relative flex items-center justify-center px-6 py-12 overflow-hidden">
        <div className="absolute inset-0 line-grid opacity-60 [mask-image:radial-gradient(55%_55%_at_50%_45%,#000,transparent)]" />
        <div className="aurora-blob absolute -top-40 right-0 w-96 h-96 rounded-full bg-ember-500/10 animate-aurora" />
        <div className="fixed top-5 right-5 z-20"><ThemeToggle /></div>
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="relative w-full max-w-[420px]"
        >
          <div className="lg:hidden mb-10"><Logo size="md" /></div>
          <div className="glass rounded-[28px] p-8 sm:p-9 shadow-lift">
            <p className="eyebrow mb-4"><span className="w-1.5 h-1.5 rounded-full bg-ember-500" />{eyebrow}</p>
            <h1 className="font-display text-[34px] leading-[1.05] font-semibold text-ink-900 mb-2">{title}</h1>
            <p className="text-ink-500 text-[15px] mb-7">{subtitle}</p>
            {children}
          </div>
          {footer && <div className="text-center text-ink-500 text-sm mt-7">{footer}</div>}
        </motion.div>
      </div>
    </div>
  );
}
