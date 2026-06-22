import React from 'react';
import { motion } from 'framer-motion';

export default function StatsCard({ icon: Icon, label, value, color = 'brand', delay = 0 }) {
  const colors = {
    brand:  'from-brand-600/30 to-purple-600/20 border-brand-500/20',
    cyan:   'from-cyan-600/30 to-teal-600/20 border-cyan-500/20',
    green:  'from-green-600/30 to-emerald-600/20 border-green-500/20',
    orange: 'from-orange-600/30 to-amber-600/20 border-orange-500/20',
  };
  const iconColors = { brand: 'text-brand-400', cyan: 'text-cyan-400', green: 'text-green-400', orange: 'text-orange-400' };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className={`rounded-2xl p-5 border bg-gradient-to-br ${colors[color]} backdrop-blur-sm`}
    >
      <div className={`w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center mb-3 ${iconColors[color]}`}>
        <Icon size={20} />
      </div>
      <p className="text-3xl font-bold text-white mb-1">{value}</p>
      <p className="text-white/50 text-sm">{label}</p>
    </motion.div>
  );
}