import React from 'react';
import { Link } from 'react-router-dom';

export function LogoMark({ className = 'w-8 h-8', tone = 'dark' }) {
  const tile = tone === 'dark' ? 'rgb(var(--ink-900))' : 'rgb(var(--paper-100))';
  const ring = tone === 'dark' ? 'rgb(var(--paper-50))' : 'rgb(var(--ink-900))';
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="10" fill={tile} />
      <circle cx="16" cy="16" r="7.5" stroke={ring} strokeWidth="2.4" />
      <circle cx="22.2" cy="9.8" r="3.2" fill="#FF5A2D" />
    </svg>
  );
}

export default function Logo({ size = 'md', linked = true, tone = 'light' }) {
  const text = { sm: 'text-[18px]', md: 'text-[20px]', lg: 'text-3xl' };
  const mark = { sm: 'w-7 h-7', md: 'w-8 h-8', lg: 'w-11 h-11' };
  const content = (
    <div className="flex items-center gap-2.5">
      <LogoMark className={mark[size]} tone={tone === 'light' ? 'dark' : 'light'} />
      <span className={`font-display font-semibold leading-none tracking-tight ${text[size]} ${tone === 'light' ? 'text-ink-900' : 'text-paper-50'}`}>
        Zoomify
      </span>
    </div>
  );
  return linked ? <Link to="/" aria-label="Zoomify home">{content}</Link> : content;
}
