import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, SearchX } from 'lucide-react';
import { getMeetingAPI } from '../api/meeting.api.js';
import { useAuth } from '../context/AuthContext.jsx';
import Logo, { LogoMark } from '../components/ui/Logo.jsx';
import Silhouette from '../components/ui/Silhouette.jsx';
import toast from 'react-hot-toast';

export default function JoinPage() {
  const { roomId }  = useParams();
  const navigate    = useNavigate();
  const { user, isAuthenticated, loading: authLoading } = useAuth();

  const [meeting, setMeeting]     = useState(null);
  const [guestName, setGuestName] = useState('');
  const [loading, setLoading]     = useState(true);
  const [notFound, setNotFound]   = useState(false);

  useEffect(() => {
    getMeetingAPI(roomId)
      .then(({ data }) => setMeeting(data.meeting))
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [roomId]);

  const handleJoin = () => {
    const name = (guestName.trim() || user?.name || '').slice(0, 50);
    if (!name) return toast.error('Enter your name to join');
    navigate(`/meeting/${roomId}`, { state: { guestName: name } });
  };

  if (loading || authLoading) return (
    <div className="min-h-screen bg-paper-100 flex items-center justify-center">
      <LogoMark className="w-12 h-12 animate-pulse-soft" />
    </div>
  );

  if (meeting?.status === 'ended') return (
    <div className="min-h-screen bg-paper-100 flex items-center justify-center px-4 text-center">
      <div>
        <p className="eyebrow mb-3">Meeting ended</p>
        <h2 className="font-display text-5xl tracking-tight text-ink-900 mb-3">{meeting.title}</h2>
        <p className="text-ink-500 mb-9">This meeting has already finished.</p>
        <button onClick={() => navigate(isAuthenticated ? '/dashboard' : '/')} className="btn-primary">
          {isAuthenticated ? 'Back to dashboard' : 'Go home'}
        </button>
      </div>
    </div>
  );

  if (notFound) return (
    <div className="min-h-screen bg-paper-100 flex items-center justify-center px-4 text-center">
      <div>
        <div className="w-16 h-16 rounded-full bg-paper-200 flex items-center justify-center mx-auto mb-7">
          <SearchX size={24} className="text-ink-500" />
        </div>
        <p className="eyebrow mb-3">404</p>
        <h2 className="font-display text-5xl tracking-tight text-ink-900 mb-3">Meeting not found</h2>
        <p className="text-ink-500 mb-9">This meeting doesn't exist or has ended.</p>
        <button onClick={() => navigate('/')} className="btn-primary">Go home</button>
      </div>
    </div>
  );

  return (
    <div className="relative min-h-screen bg-paper-100 flex items-center justify-center px-4 py-10 overflow-hidden">
      <div className="absolute inset-0 dot-grid opacity-60 [mask-image:radial-gradient(60%_60%_at_50%_50%,#000,transparent)]" />
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="relative w-full max-w-[860px]">
        <div className="flex justify-center mb-8"><Logo size="md" /></div>

        <div className="grid md:grid-cols-[1.1fr_1fr] bg-paper-50 border border-ink-900/10 rounded-[32px] overflow-hidden shadow-lift">
          <div className="relative min-h-[280px] bg-ink-900 grain-dark">
            <Silhouette tone={2} />
            <div className="absolute inset-x-0 bottom-0 p-5 bg-gradient-to-t from-black/70 to-transparent">
              <span className="inline-flex items-center gap-2 bg-ink-950/60 backdrop-blur-md rounded-full pl-2.5 pr-3 py-1">
                <span className="w-1.5 h-1.5 rounded-full bg-ember-400 animate-pulse-soft" />
                <span className="text-paper-50 text-[12px] font-medium">Camera preview starts inside</span>
              </span>
            </div>
          </div>

          <div className="p-8 flex flex-col justify-center">
            <p className="eyebrow mb-3">You're invited</p>
            <h2 className="font-display text-[44px] leading-[1.02] tracking-tight text-ink-900 mb-3">{meeting?.title}</h2>
            <p className="text-ink-500 text-sm mb-7">
              Hosted by {meeting?.host?.name} · {meeting?.participants?.length || 0} joined
            </p>

            {!isAuthenticated && (
              <div className="mb-4">
                <label className="block text-ink-600 text-[13px] mb-2 font-medium">Your name</label>
                <input
                  type="text" value={guestName} onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Enter your name" className="input-field"
                  onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
                />
              </div>
            )}

            <button onClick={handleJoin} className="btn-accent w-full py-3.5">
              Join meeting <ArrowRight size={16} />
            </button>

            {!isAuthenticated && (
              <p className="text-center text-ink-500 text-xs mt-5">
                Have an account? <Link to="/login" state={{ from: `/join/${roomId}` }} className="text-ink-900 underline underline-offset-4">Sign in</Link> for more features
              </p>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
