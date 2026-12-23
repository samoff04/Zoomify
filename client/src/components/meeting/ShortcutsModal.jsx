import React from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';

export const SHORTCUTS = [
  ['M', 'Mute or unmute'],
  ['V', 'Camera on or off'],
  ['H', 'Raise or lower hand'],
  ['C', 'Open chat'],
  ['P', 'Open people'],
  ['N', 'Open notes'],
  ['K', 'Toggle captions'],
  ['L', 'Switch grid or speaker view'],
  ['F', 'Fullscreen'],
  ['?', 'Show this list'],
];

export default function ShortcutsModal({ onClose }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center px-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.96, y: 10 }}
        animate={{ scale: 1, y: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-paper-100 text-ink-900 rounded-3xl p-7 w-full max-w-sm shadow-dark"
        role="dialog"
        aria-label="Keyboard shortcuts"
      >
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-display text-3xl">Shortcuts</h3>
          <button onClick={onClose} aria-label="Close" className="w-9 h-9 rounded-full text-ink-500 hover:text-ink-900 hover:bg-ink-900/[0.06] flex items-center justify-center"><X size={16} /></button>
        </div>
        <ul className="divide-y divide-ink-900/10">
          {SHORTCUTS.map(([key, label]) => (
            <li key={key} className="flex items-center justify-between py-2.5 text-sm">
              <span className="text-ink-700">{label}</span>
              <kbd className="font-mono text-xs bg-paper-200 border border-ink-900/10 rounded-md px-2 py-1 min-w-[28px] text-center">{key}</kbd>
            </li>
          ))}
        </ul>
      </motion.div>
    </motion.div>
  );
}
