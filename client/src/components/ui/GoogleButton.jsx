import React, { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { getAuthConfigAPI } from '../../api/auth.api.js';
import { useTheme } from '../../context/ThemeContext.jsx';

const SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

const loadScript = () =>
  new Promise((resolve, reject) => {
    if (window.google?.accounts?.id) return resolve();
    const existing = document.querySelector(`script[src="${SCRIPT_SRC}"]`);
    if (existing) {
      existing.addEventListener('load', resolve, { once: true });
      existing.addEventListener('error', reject, { once: true });
      return undefined;
    }
    const script = document.createElement('script');
    script.src = SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = resolve;
    script.onerror = reject;
    document.head.appendChild(script);
    return undefined;
  });

export default function GoogleButton({ onCredential, text = 'continue_with' }) {
  const holder = useRef(null);
  const callbackRef = useRef(onCredential);
  const { resolved } = useTheme();
  const [clientId, setClientId] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    callbackRef.current = onCredential;
  });

  useEffect(() => {
    let alive = true;
    getAuthConfigAPI()
      .then(({ data }) => { if (alive && data.googleClientId) setClientId(data.googleClientId); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!clientId || !holder.current) return undefined;
    let alive = true;
    loadScript()
      .then(() => {
        if (!alive || !holder.current) return;
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: (response) => callbackRef.current?.(response.credential),
          ux_mode: 'popup',
        });
        holder.current.innerHTML = '';
        window.google.accounts.id.renderButton(holder.current, {
          type: 'standard',
          theme: resolved === 'dark' ? 'filled_black' : 'outline',
          size: 'large',
          shape: 'pill',
          text,
          width: Math.min(holder.current.offsetWidth || 360, 400),
          logo_alignment: 'center',
        });
        setReady(true);
      })
      .catch(() => toast.error('Could not load Google sign-in'));
    return () => { alive = false; };
  }, [clientId, resolved, text]);

  if (!clientId) return null;

  return (
    <div
      ref={holder}
      className={`w-full flex justify-center min-h-[44px] transition-opacity ${ready ? 'opacity-100' : 'opacity-0'}`}
      aria-label="Continue with Google"
    />
  );
}
