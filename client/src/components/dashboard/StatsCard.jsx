import React from 'react';
import { motion } from 'framer-motion';

export default function StatsCard({ icon: Icon, label, value, color = 'brand', delay = 0 }) {
  const accent = { brand: 'text-ink-900', cyan: 'text-ink-900', green: 'text-moss-500', orange: 'text-ember-500' };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="px-6 py-6 first:pl-0 md:border-l md:first:border-l-0 border-ink-900/10"
    >
      <div className="flex items-center gap-2 mb-4 text-ink-400">
        <Icon size={14} />
        <span className="font-mono text-[11px] uppercase tracking-[0.14em]">{label}</span>
      </div>
      <p className={`font-display text-6xl leading-none tracking-tight ${accent[color] || accent.brand}`}>{value}</p>
    </motion.div>
  );
}
