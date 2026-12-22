import React from 'react';

const TONES = [
  { bg: 'from-[#3a2f2a] to-[#1b1613]', fg: '#d9b79c', accent: '#f2521f' },
  { bg: 'from-[#2c3430] to-[#131715]', fg: '#b9cbbd', accent: '#f2521f' },
  { bg: 'from-[#38302b] to-[#1a1512]', fg: '#e3c7a8', accent: '#f2521f' },
  { bg: 'from-[#2b2f38] to-[#14161b]', fg: '#c3c8d6', accent: '#f2521f' },
];

export default function Silhouette({ tone = 0, className = '' }) {
  const t = TONES[tone % TONES.length];
  return (
    <div className={`absolute inset-0 overflow-hidden bg-gradient-to-b ${t.bg} ${className}`}>
      <div className="absolute inset-0 opacity-60" style={{ background: 'radial-gradient(60% 50% at 50% 30%, rgba(255,255,255,0.14), transparent 70%)' }} />
      <div className="absolute left-1/2 -translate-x-1/2 bottom-[-6%] w-[58%] h-[46%] rounded-t-[999px]" style={{ background: t.fg, opacity: 0.88 }} />
      <div className="absolute left-1/2 -translate-x-1/2 top-[24%] w-[24%] aspect-square rounded-full" style={{ background: t.fg }} />
    </div>
  );
}
