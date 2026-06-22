import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Video, Mic, MicOff, VideoOff, ArrowRight } from 'lucide-react';
import { getMeetingAPI } from '../api/meeting.api.js';
import { useAuth } from '../context/AuthContext.jsx';
import Logo from '../components/ui/Logo.jsx';
import toast from 'react-hot-toast';

export default function JoinPage() {
  const { roomId }  = useParams();
  const navigate    = useNavigate();
  const { user, isAuthenticated } = useAuth();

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
    if (!isAuthenticated && !guestName.trim()) {
      return toast.error('Enter your name to join');
    }
    navigate(`/meeting/${roomId}`, { state: { guestName: guestName || user?.name } });
  };

  if (loading) return (
    <div className="min-h-screen bg-dark-900 flex items-center justify-center">
      <div className="w-10 h-10 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (notFound) return (
    <div className="min-h-screen bg-dark-900 flex items-center justify-center px-4 text-center">
      <div>
        <p className="text-6xl mb-4">🔍</p>
        <h2 className="font-display text-2xl font-bold text-white mb-2">Meeting not found</h2>
        <p className="text-white/40 mb-6">This meeting doesn't exist or has ended.</p>
        <button onClick={() => navigate('/')} className="btn-primary">Go home</button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-dark-900 bg-mesh flex items-center justify-center px-4">
      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
        <div className="text-center mb-8"><Logo size="md" /></div>

        <div className="card">
          <div className="text-center mb-6">
            <div className="w-16 h-16 bg-brand-600/20 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Video size={28} className="text-brand-400" />
            </div>
            <h2 className="font-display text-2xl font-bold text-white mb-1">{meeting?.title}</h2>
            <p className="text-white/40 text-sm">
              Hosted by {meeting?.host?.name} · {meeting?.participants?.length || 0} joined
            </p>
          </div>

          {!isAuthenticated && (
            <div className="mb-4">
              <label className="block text-white/60 text-sm mb-2">Your name</label>
              <input
                type="text" value={guestName} onChange={(e) => setGuestName(e.target.value)}
                placeholder="Enter your name" className="input-field"
                onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
              />
            </div>
          )}

          <button onClick={handleJoin} className="btn-primary w-full flex items-center justify-center gap-2">
            Join Meeting <ArrowRight size={16} />
          </button>

          {!isAuthenticated && (
            <p className="text-center text-white/30 text-xs mt-4">
              Have an account? <a href="/login" className="text-brand-400">Sign in</a> for more features
            </p>
          )}
        </div>
      </motion.div>
    </div>
  );
}