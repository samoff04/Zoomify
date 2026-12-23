import React from 'react';
import Logo from './Logo.jsx';
import Silhouette from './Silhouette.jsx';

export default function AuthAside() {
  return (
    <aside data-theme="light" className="relative hidden lg:flex flex-col justify-between overflow-hidden p-12 bg-ink-900 grain-dark">
      <div className="absolute inset-0 dot-grid-dark" />
      <div className="absolute -right-24 top-24 w-[26rem] grid grid-cols-2 gap-3 rotate-[6deg] opacity-90">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={`relative aspect-[4/5] rounded-[22px] overflow-hidden ${i === 1 ? 'speaking-ring' : 'ring-1 ring-white/10'} ${i % 2 ? 'translate-y-8' : ''}`}>
            <Silhouette tone={i} />
          </div>
        ))}
      </div>
      <div className="absolute inset-0 bg-gradient-to-r from-ink-900 via-ink-900/80 to-transparent" />

      <div className="relative"><Logo size="md" tone="dark" /></div>

      <div className="relative max-w-md pb-6">
        <p className="eyebrow !text-ember-400 mb-5">Zoomify</p>
        <h2 className="font-display text-[56px] leading-[1.02] tracking-tight text-paper-50">
          Meetings, <em className="text-ember-400">minus</em> the noise.
        </h2>
        <p className="text-paper-50/55 mt-5 leading-relaxed">
          Notes that write themselves, reactions that feel human, and focus when it matters.
        </p>
      </div>
    </aside>
  );
}
