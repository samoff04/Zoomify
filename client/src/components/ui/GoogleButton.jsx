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
  const [configLoaded, setConfigLoaded] = useState(false);

  useEffect(() => {
    callbackRef.current = onCredential;
  });

  useEffect(() => {
    let alive = true;
    getAuthConfigAPI()
      .then(({ data }) => { if (alive && data.googleClientId) setClientId(data.googleClientId); })
      .catch(() => {})
      .finally(() => { if (alive) setConfigLoaded(true); });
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

  if (!clientId) {
    if (!configLoaded) return <div className="min-h-[44px]" />;
    return (
      <button
        type="button"
        onClick={() => toast('Google sign-in is not set up yet. Add GOOGLE_CLIENT_ID to server/.env and restart the server.', { duration: 6000 })}
        className="w-full min-h-[44px] rounded-full border border-ink-900/20 bg-paper-50 hover:bg-paper-200 text-ink-900 text-sm font-medium flex items-center justify-center gap-3 transition-colors"
      >
        <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
          <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/>
          <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/>
          <path fill="#FBBC05" d="M10.5 28.7c-.5-1.5-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.4 0 20.1 0 24s.9 7.6 2.6 10.8l7.9-6.1z"/>
          <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/>
        </svg>
        Continue with Google
      </button>
    );
  }

  return (
    <div
      ref={holder}
      className={`w-full flex justify-center min-h-[44px] transition-opacity ${ready ? 'opacity-100' : 'opacity-0'}`}
      aria-label="Continue with Google"
    />
  );
}
