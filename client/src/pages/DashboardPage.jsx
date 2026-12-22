import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Video, Plus, Link2, Clock, Users, BarChart2,
  LogOut, Copy, X, Settings, ArrowUpRight,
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
    const raw = joinId.trim();
    if (!raw) return toast.error('Enter a meeting ID or link');
    const match = raw.match(/(?:join|meeting)\/([A-Za-z0-9-]+)/) || raw.match(/^([A-Za-z0-9-]+)$/);
    if (!match) return toast.error('That does not look like a meeting ID or link');
    navigate(`/join/${match[1]}`);
  };

  const copyLink = async (roomId) => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/join/${roomId}`);
      toast.success('Meeting link copied');
    } catch {
      toast.error('Could not copy the link');
    }
  };

  const initials = user?.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2) || 'U';

  return (
    <div className="relative min-h-screen bg-paper-100">
      <header className="sticky top-0 z-30 bg-paper-100/85 backdrop-blur-md border-b border-ink-900/10">
        <div className="max-w-6xl mx-auto px-6 h-[72px] flex items-center justify-between">
          <Logo size="sm" />
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-ink-900 font-medium text-[13px] leading-tight">{user?.name}</p>
              <p className="text-ink-400 text-xs">{user?.email}</p>
            </div>
            <div className="avatar w-10 h-10 text-lg">{initials}</div>
            <button onClick={logout} aria-label="Log out"
              className="w-10 h-10 rounded-full border border-ink-900/15 hover:border-ink-900/40 hover:bg-ink-900/[0.05] text-ink-600
                         flex items-center justify-center transition-all">
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </header>

      <main className="relative max-w-6xl mx-auto px-6 pt-14 pb-20">
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="mb-12">
          <p className="eyebrow mb-4">{new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1 className="font-display text-6xl md:text-[84px] leading-[0.95] tracking-tight text-ink-900">
            Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'},<br />
            <em className="text-ember-500">{user?.name?.split(' ')[0]}.</em>
          </h1>
        </motion.div>

        <div className="grid md:grid-cols-[1.4fr_1fr] gap-4 mb-14">
          <motion.button
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            onClick={() => setShowNew(true)} disabled={creating}
            whileHover={{ y: -3 }} whileTap={{ scale: 0.99 }}
            className="relative overflow-hidden rounded-[28px] p-8 text-left group bg-ink-900 text-paper-50 grain-dark min-h-[220px] flex flex-col justify-between"
          >
            <div className="absolute inset-0 dot-grid-dark opacity-70" />
            <div className="absolute -right-10 -top-10 w-56 h-56 rounded-full border border-white/10" />
            <div className="absolute -right-2 top-2 w-32 h-32 rounded-full border border-white/10" />
            <span className="absolute right-12 top-12 w-6 h-6 rounded-full bg-ember-500 group-hover:scale-125 transition-transform" />
            <div className="relative w-12 h-12 rounded-full bg-paper-50 text-ink-900 flex items-center justify-center">
              <Plus size={20} />
            </div>
            <div className="relative">
              <h3 className="font-display text-5xl leading-none tracking-tight mb-2">New meeting</h3>
              <p className="text-paper-50/55 text-sm">Start an instant video call</p>
            </div>
          </motion.button>

          <motion.button
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
            onClick={() => setShowJoin(true)}
            whileHover={{ y: -3 }} whileTap={{ scale: 0.99 }}
            className="relative overflow-hidden rounded-[28px] p-8 text-left group bg-paper-50 border border-ink-900/10 hover:border-ink-900/30 shadow-soft transition-colors min-h-[220px] flex flex-col justify-between"
          >
            <div className="flex items-start justify-between">
              <div className="w-12 h-12 rounded-full border border-ink-900/15 flex items-center justify-center text-ink-900">
                <Link2 size={19} />
              </div>
              <ArrowUpRight size={20} className="text-ink-400 group-hover:text-ink-900 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
            </div>
            <div>
              <h3 className="font-display text-4xl leading-none tracking-tight text-ink-900 mb-2">Join with a code</h3>
              <p className="text-ink-500 text-sm">Enter a meeting ID or link</p>
            </div>
          </motion.button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 border-y border-ink-900/10 mb-16">
          <StatsCard icon={Video}     label="Meetings" value={stats.totalMeetings} color="brand" delay={0.2} />
          <StatsCard icon={Clock}     label="Minutes"  value={stats.totalMinutes}  color="cyan"  delay={0.25} />
          <StatsCard icon={Users}     label="People met" value={meetings.reduce((a, m) => a + (m.participants?.length || 0), 0)} color="green" delay={0.3} />
          <StatsCard icon={BarChart2} label="Live now"     value={meetings.filter((m) => m.status === 'active').length} color="orange" delay={0.35} />
        </div>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}>
          <div className="flex items-end justify-between mb-4">
            <h2 className="font-display text-4xl tracking-tight text-ink-900">Your meetings</h2>
            <span className="font-mono text-xs text-ink-400">{meetings.length} total</span>
          </div>
          {loading ? (
            <div className="flex justify-center py-16">
              <div className="w-7 h-7 border-2 border-ink-900/15 border-t-ember-500 rounded-full animate-spin" />
            </div>
          ) : meetings.length === 0 ? (
            <div className="border border-dashed border-ink-900/20 rounded-[28px] p-16 text-center">
              <p className="font-display text-4xl text-ink-900 mb-2">Nothing here yet</p>
              <p className="text-ink-500 text-sm">Start your first meeting and it will show up here.</p>
            </div>
          ) : (
            <div className="border-t border-ink-900/15">
              {meetings.map((m) => (
                <MeetingCard key={m._id} meeting={m}
                  onJoin={(id) => navigate(`/meeting/${id}`)}
                  onCopy={copyLink} />
              ))}
            </div>
          )}
        </motion.div>
      </main>

      <AnimatePresence>
        {showNew && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-ink-950/60 backdrop-blur-sm z-50 flex items-center justify-center px-4"
            onClick={(e) => e.target === e.currentTarget && setShowNew(false)}
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.96, opacity: 0, y: 10 }}
              className="bg-paper-100 shadow-lift rounded-[28px] p-8 w-full max-w-md"
            >
              <div className="flex justify-between items-start mb-7">
                <div>
                  <p className="eyebrow mb-2">Instant call</p>
                  <h3 className="font-display text-4xl leading-none tracking-tight text-ink-900">New meeting</h3>
                </div>
                <button onClick={() => setShowNew(false)} aria-label="Close" className="w-9 h-9 rounded-full text-ink-500 hover:text-ink-900 hover:bg-ink-900/[0.07] flex items-center justify-center transition-colors"><X size={18} /></button>
              </div>
              <input
                type="text" value={newTitle} onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Meeting title (optional)" className="input-field mb-4"
                onKeyDown={(e) => e.key === 'Enter' && createMeeting()}
              />
              <button onClick={createMeeting} disabled={creating} className="btn-accent w-full py-3.5">
                {creating ? 'Creating...' : 'Start meeting'}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showJoin && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-ink-950/60 backdrop-blur-sm z-50 flex items-center justify-center px-4"
            onClick={(e) => e.target === e.currentTarget && setShowJoin(false)}
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.96, opacity: 0, y: 10 }}
              className="bg-paper-100 shadow-lift rounded-[28px] p-8 w-full max-w-md"
            >
              <div className="flex justify-between items-start mb-7">
                <div>
                  <p className="eyebrow mb-2">Enter room</p>
                  <h3 className="font-display text-4xl leading-none tracking-tight text-ink-900">Join meeting</h3>
                </div>
                <button onClick={() => setShowJoin(false)} aria-label="Close" className="w-9 h-9 rounded-full text-ink-500 hover:text-ink-900 hover:bg-ink-900/[0.07] flex items-center justify-center transition-colors"><X size={18} /></button>
              </div>
              <input
                type="text" value={joinId} onChange={(e) => setJoinId(e.target.value)}
                placeholder="Enter meeting ID or paste link"
                className="input-field mb-4"
                onKeyDown={(e) => e.key === 'Enter' && joinMeeting()}
              />
              <button onClick={joinMeeting} className="btn-accent w-full py-3.5">Join now</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
