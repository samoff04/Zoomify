import React from 'react';
import { Link } from 'react-router-dom';

export default function Logo({ size = 'md', linked = true }) {
  const sizes = { sm: 'text-lg', md: 'text-2xl', lg: 'text-4xl' };
  const content = (
    <div className="flex items-center gap-2">
      <div className="relative">
        <div className={`${size === 'lg' ? 'w-10 h-10' : 'w-8 h-8'} bg-gradient-to-br from-brand-500 to-purple-500 rounded-xl flex items-center justify-center`}>
          <svg viewBox="0 0 24 24" fill="white" className={size === 'lg' ? 'w-6 h-6' : 'w-5 h-5'}>
            <path d="M15 10l4.553-2.276A1 1 0 0121 8.723v6.554a1 1 0 01-1.447.894L15 14v-4z" />
            <rect x="2" y="6" width="13" height="12" rx="2" />
          </svg>
        </div>
      </div>
      <span className={`font-display font-bold ${sizes[size]} text-gradient`}>Zoomify</span>
    </div>
  );
  return linked ? <Link to="/">{content}</Link> : content;
}