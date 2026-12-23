import React from 'react';

const TONES = [
  { bg: 'from-[#2a2f3d] to-[#12141b]', fg: '#c9b8ad', accent: '#FF5A2D' },
  { bg: 'from-[#243238] to-[#0f1519]', fg: '#aebfc2', accent: '#FF5A2D' },
  { bg: 'from-[#33283a] to-[#15101a]', fg: '#cdb9c9', accent: '#FF5A2D' },
  { bg: 'from-[#2b3040] to-[#11131a]', fg: '#b9c0d4', accent: '#FF5A2D' },
];

export default function Silhouette({ tone = 0, className = '' }) {
  const t = TONES[tone % TONES.length];
  return (
    <div className={`absolute inset-0 overflow-hidden bg-gradient-to-b ${t.bg} ${className}`}>
      <div className="absolute inset-0 opacity-70" style={{ background: 'radial-gradient(60% 50% at 50% 28%, rgba(255,255,255,0.12), transparent 70%)' }} />
      <div className="absolute left-1/2 -translate-x-1/2 bottom-[-6%] w-[58%] h-[46%] rounded-t-[999px]" style={{ background: t.fg, opacity: 0.85 }} />
      <div className="absolute left-1/2 -translate-x-1/2 top-[24%] w-[24%] aspect-square rounded-full" style={{ background: t.fg }} />
    </div>
  );
}
