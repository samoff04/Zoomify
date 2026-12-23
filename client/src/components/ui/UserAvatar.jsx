import React from 'react';

const initialsOf = (name = '') =>
  name.split(' ').filter(Boolean).map((n) => n[0]).join('').toUpperCase().slice(0, 2) || 'U';

export default function UserAvatar({ name, src, className = 'w-10 h-10 text-lg' }) {
  if (src) {
    return (
      <img
        src={src}
        alt={name ? `${name}'s profile photo` : 'Profile photo'}
        className={`rounded-full object-cover flex-shrink-0 bg-paper-200 ${className}`}
        draggable={false}
      />
    );
  }
  return <div className={`avatar ${className}`}>{initialsOf(name)}</div>;
}
