import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export function Field({ label, icon: Icon, right, ...props }) {
  return (
    <div>
      <label className="block text-ink-600 text-[13px] mb-2 font-medium">{label}</label>
      <div className="relative">
        {Icon && <Icon size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-400" />}
        <input {...props} className={`input-field ${Icon ? 'pl-11' : ''} ${right ? 'pr-11' : ''}`} />
        {right}
      </div>
    </div>
  );
}

export function PasswordField({ label = 'Password', icon, ...props }) {
  const [show, setShow] = useState(false);
  return (
    <Field
      label={label}
      icon={icon}
      type={show ? 'text' : 'password'}
      right={(
        <button type="button" onClick={() => setShow(!show)} aria-label="Toggle password visibility"
          className="absolute right-4 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-900 transition-colors">
          {show ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      )}
      {...props}
    />
  );
}

export function Divider({ children }) {
  return (
    <div className="flex items-center gap-4 my-6">
      <span className="h-px flex-1 bg-ink-900/10" />
      <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink-400">{children}</span>
      <span className="h-px flex-1 bg-ink-900/10" />
    </div>
  );
}

export function Remember({ checked, onChange }) {
  return (
    <label className="inline-flex items-center gap-2.5 text-[13px] text-ink-600 cursor-pointer select-none">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)}
        className="w-4 h-4 rounded border-ink-900/25 accent-[#FF5A2D]" />
      Keep me signed in
    </label>
  );
}

export function Spinner() {
  return <div className="w-5 h-5 border-2 border-current/30 border-t-current rounded-full animate-spin" />;
}
