import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Video, Plus, Link2, Clock, Users, BarChart2,
  LogOut, Copy, X, Settings,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { createMeetingAPI, getUserMeetingsAPI, getStatsAPI } from '../api/meeting.api.js';
import MeetingCard from '../components/dashboard/MeetingCard.jsx';
import StatsCard from '../components/dashboard/StatsCard.jsx';
import Logo from '../components/ui/Logo.jsx';
import toast from 'react-hot-toast';

export default function DashboardPage() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [meetings, setMeetings] = useState([]);
  const [stats, setStats]       = useState({ totalMeetings: 0, totalMinutes: 0 });
  const [loading, setLoading]   = useState(true);
  const [creating, setCreating] = useState(false);
  const [showJoin, setShowJoin] = useState(false);
  const [joinId, setJoinId]     = useState('');
  const [showNew, setShowNew]   = useState(false);
  const [newTitle, setNewTitle] = useState('');

  useEffect(() => {
    Promise.all([getUserMeetingsAPI(), getStatsAPI()])
      .then(([mRes, sRes]) => {
        setMeetings(mRes.data.meetings);
        setStats(sRes.data.stats);
      })
      .catch(() => toast.error('Failed to load data'))
      .finally(() => setLoading(false));
  }, []);

  const createMeeting = async () => {
    setCreating(true);
    try {
      const { data } = await createMeetingAPI({ title: newTitle || 'Instant Meeting' });
      toast.success('Meeting created!');
      navigate(`/meeting/${data.meeting.roomId}`);
    } catch {
      toast.error('Failed to create meeting');
    } finally {
      setCreating(false);
    }
  };

  const joinMeeting = () => {
    if (!joinId.trim()) return toast.error('Enter a meeting ID');
    navigate(`/meeting/${joinId.trim()}`);
  };

  const copyLink = (roomId) => {
    navigator.clipboard.writeText(`${window.location.origin}/join/${roomId}`);
    toast.success('Link copied!');
  };

  const initials = user?.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2) || 'U';

  return (
    <div className="min-h-screen bg-dark-900 bg-mesh">
      {/* Topbar */}
      <header className="glass-dark border-b border-white/6 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <Logo size="sm" />
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-white font-medium text-sm">{user?.name}</p>
              <p className="text-white/40 text-xs">{user?.email}</p>
            </div>
            <div className="avatar w-9 h-9 text-sm">{initials}</div>
            <button onClick={logout}
              className="w-9 h-9 rounded-xl bg-dark-500 hover:bg-red-600/20 text-white/50
                         hover:text-red-400 flex items-center justify-center transition-all">
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10">
        {/* Greeting */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mb-10">
          <h1 className="font-display text-4xl font-bold text-white mb-2">
            Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'}, {user?.name?.split(' ')[0]} 👋
          </h1>
          <p className="text-white/40">What would you like to do today?</p>
        </motion.div>

        {/* Quick actions */}
        <div className="grid sm:grid-cols-2 gap-4 mb-10">
          <motion.button
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            onClick={() => setShowNew(true)} disabled={creating}
            whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
            className="glass border border-brand-500/30 rounded-2xl p-6 text-left hover:bg-brand-600/10
                       transition-all group"
          >
            <div className="w-12 h-12 bg-brand-600/30 rounded-xl flex items-center justify-center mb-4
                            group-hover:bg-brand-600/50 transition-colors">
              <Plus size={22} className="text-brand-400" />
            </div>
            <h3 className="font-semibold text-white text-lg mb-1">New Meeting</h3>
            <p className="text-white/40 text-sm">Start an instant video call</p>
          </motion.button>

          <motion.button
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
            onClick={() => setShowJoin(true)}
            whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
            className="glass border border-white/8 rounded-2xl p-6 text-left hover:bg-white/5
                       transition-all group"
          >
            <div className="w-12 h-12 bg-dark-500 rounded-xl flex items-center justify-center mb-4
                            group-hover:bg-dark-400 transition-colors">
              <Link2 size={22} className="text-white/60" />
            </div>
            <h3 className="font-semibold text-white text-lg mb-1">Join Meeting</h3>
            <p className="text-white/40 text-sm">Enter a meeting ID or link</p>
          </motion.button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
          <StatsCard icon={Video}     label="Total Meetings" value={stats.totalMeetings} color="brand" delay={0.2} />
          <StatsCard icon={Clock}     label="Minutes Spent"  value={stats.totalMinutes}  color="cyan"  delay={0.25} />
          <StatsCard icon={Users}     label="Participants"   value={meetings.reduce((a, m) => a + (m.participants?.length || 0), 0)} color="green" delay={0.3} />
          <StatsCard icon={BarChart2} label="Active Now"     value={meetings.filter((m) => m.status === 'active').length} color="orange" delay={0.35} />
        </div>

        {/* Meetings */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}>
          <h2 className="font-display text-xl font-semibold text-white mb-4">Your Meetings</h2>
          {loading ? (
            <div className="flex justify-center py-12">
              <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : meetings.length === 0 ? (
            <div className="glass rounded-2xl p-12 text-center">
              <Video size={40} className="text-white/20 mx-auto mb-4" />
              <p className="text-white/40">No meetings yet. Start your first one!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {meetings.map((m) => (
                <MeetingCard key={m._id} meeting={m}
                  onJoin={(id) => navigate(`/meeting/${id}`)} />
              ))}
            </div>
          )}
        </motion.div>
      </main>

      {/* New Meeting Modal */}
      <AnimatePresence>
        {showNew && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center px-4"
            onClick={(e) => e.target === e.currentTarget && setShowNew(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="glass-dark rounded-3xl p-8 w-full max-w-md border border-white/10"
            >
              <div className="flex justify-between items-start mb-6">
                <h3 className="font-display text-2xl font-bold text-white">New Meeting</h3>
                <button onClick={() => setShowNew(false)} className="text-white/40 hover:text-white"><X size={20} /></button>
              </div>
              <input
                type="text" value={newTitle} onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Meeting title (optional)" className="input-field mb-4"
                onKeyDown={(e) => e.key === 'Enter' && createMeeting()}
              />
              <button onClick={createMeeting} disabled={creating} className="btn-primary w-full">
                {creating ? 'Creating...' : 'Start Meeting'}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Join Modal */}
      <AnimatePresence>
        {showJoin && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center px-4"
            onClick={(e) => e.target === e.currentTarget && setShowJoin(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="glass-dark rounded-3xl p-8 w-full max-w-md border border-white/10"
            >
              <div className="flex justify-between items-start mb-6">
                <h3 className="font-display text-2xl font-bold text-white">Join Meeting</h3>
                <button onClick={() => setShowJoin(false)} className="text-white/40 hover:text-white"><X size={20} /></button>
              </div>
              <input
                type="text" value={joinId} onChange={(e) => setJoinId(e.target.value)}
                placeholder="Enter meeting ID or paste link"
                className="input-field mb-4"
                onKeyDown={(e) => e.key === 'Enter' && joinMeeting()}
              />
              <button onClick={joinMeeting} className="btn-primary w-full">Join Now</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}