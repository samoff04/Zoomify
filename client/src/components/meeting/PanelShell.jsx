import React from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';

export default function PanelShell({ eyebrow, title, onClose, children, footer }) {
  return (
    <motion.div
      initial={{ x: 320, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 320, opacity: 0 }}
      transition={{ type: 'spring', damping: 25 }}
      className="bg-paper-100 text-ink-900 shadow-dark flex flex-col h-full rounded-[22px] overflow-hidden"
      style={{ width: 340 }}
    >
      <div className="flex items-center justify-between px-5 pt-5 pb-4">
        <div>
          <p className="eyebrow mb-1.5">{eyebrow}</p>
          <h3 className="font-display text-[28px] leading-none text-ink-900">{title}</h3>
        </div>
        <button onClick={onClose} aria-label={`Close ${title}`} className="w-8 h-8 rounded-full text-ink-500 hover:text-ink-900 hover:bg-ink-900/[0.07] flex items-center justify-center transition-colors">
          <X size={17} />
        </button>
      </div>
      <div className="mx-5 border-t border-ink-900/10" />
      <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
      {footer && <div className="px-5 py-4 border-t border-ink-900/10">{footer}</div>}
    </motion.div>
  );
}
