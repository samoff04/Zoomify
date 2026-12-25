import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Video, Plus, Link2, Clock, Users, BarChart2,
  Copy, X, ArrowUpRight, CalendarDays, CheckSquare,
} from 'lucide-react';
import CalendarView from '../components/dashboard/CalendarView.jsx';
import { LiveNow, NextUp, WeekChart, TalkShare, TopPeople } from '../components/dashboard/Insights.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import {
  createMeetingAPI, getUserMeetingsAPI, getStatsAPI,
  getOpenActionItemsAPI, toggleActionItemAPI,
} from '../api/meeting.api.js';
import { downloadInvite } from '../utils/calendar.js';
import MeetingCard from '../components/dashboard/MeetingCard.jsx';
import StatsCard from '../components/dashboard/StatsCard.jsx';
import Logo from '../components/ui/Logo.jsx';
import ThemeToggle from '../components/ui/ThemeToggle.jsx';
import UserMenu from '../components/ui/UserMenu.jsx';
import toast from 'react-hot-toast';

export default function DashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [meetings, setMeetings] = useState([]);
  const [stats, setStats]       = useState({ totalMeetings: 0, totalMinutes: 0, peopleMet: 0, liveNow: 0, avgMinutes: 0, talkShare: null, talkShareMeetings: 0, week: [], topPeople: [] });
  const [loading, setLoading]   = useState(true);
  const [creating, setCreating] = useState(false);
  const [showJoin, setShowJoin] = useState(false);
  const [joinId, setJoinId]     = useState('');
  const [showNew, setShowNew]   = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [mode, setMode]         = useState('now');
  const [date, setDate]         = useState('');
  const [time, setTime]         = useState('');
  const [description, setDescription] = useState('');
  const [followUps, setFollowUps]     = useState([]);
  const [now, setNow]                    = useState(() => Date.now());

  useEffect(() => {
    Promise.all([getUserMeetingsAPI(), getStatsAPI(), getOpenActionItemsAPI().catch(() => null)])
      .then(([mRes, sRes, aRes]) => {
        setMeetings(mRes.data.meetings);
        setStats(sRes.data.stats);
        setFollowUps(aRes?.data.items || []);
      })
      .catch(() => toast.error('Failed to load data'))
      .finally(() => setLoading(false));

    const refresh = () => {
      if (document.hidden) return;
      Promise.all([getUserMeetingsAPI(), getStatsAPI()])
        .then(([mRes, sRes]) => {
          setMeetings(mRes.data.meetings);
          setStats(sRes.data.stats);
          setNow(Date.now());
        })
        .catch(() => {});
    };
    const timer = setInterval(refresh, 15000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);

  const closeNew = () => {
    setShowNew(false);
    setMode('now');
    setNewTitle('');
    setDate('');
    setTime('');
    setDescription('');
  };

  const createMeeting = async () => {
    let scheduledFor;
    if (mode === 'later') {
      if (!date || !time) return toast.error('Pick a date and time');
      const when = new Date(`${date}T${time}`);
      if (Number.isNaN(when.getTime()) || when.getTime() < Date.now() - 60000) {
        return toast.error('Choose a time in the future');
      }
      scheduledFor = when.toISOString();
    }
    setCreating(true);
    try {
      const { data } = await createMeetingAPI({
        title: newTitle.trim() || (mode === 'later' ? 'Scheduled meeting' : 'Instant Meeting'),
        description: description.trim(),
        scheduledFor,
      });
      if (mode === 'later') {
        setMeetings((prev) => [data.meeting, ...prev]);
        toast.success('Meeting scheduled');
        closeNew();
      } else {
        navigate(`/join/${data.meeting.roomId}`);
      }
    } catch {
      toast.error('Failed to create meeting');
    } finally {
      setCreating(false);
    }
  };

  const reloadMeetings = useCallback(() => {
    getUserMeetingsAPI().then((res) => setMeetings(res.data.meetings)).catch(() => {});
    getStatsAPI().then((res) => setStats(res.data.stats)).catch(() => {});
  }, []);

  const joinMeeting = () => {
    const raw = joinId.trim();
    if (!raw) return toast.error('Enter a meeting ID or link');
    const match = raw.match(/(?:join|meeting)\/([A-Za-z0-9-]+)/) || raw.match(/^([A-Za-z0-9-]+)$/);
    if (!match) return toast.error('That does not look like a meeting ID or link');
    navigate(`/join/${match[1]}`);
  };

  const addToCalendar = (m) => downloadInvite({
    title: m.title,
    description: m.description,
    start: m.scheduledFor,
    url: `${window.location.origin}/join/${m.roomId}`,
    uid: m.roomId,
  });

  const toggleFollowUp = async (item) => {
    const done = !item.done;
    setFollowUps((prev) => prev.map((i) => (i._id === item._id ? { ...i, done } : i)));
    try {
      await toggleActionItemAPI(item.roomId, item._id, done);
    } catch {
      setFollowUps((prev) => prev.map((i) => (i._id === item._id ? { ...i, done: !done } : i)));
      toast.error('Could not update that follow-up');
    }
  };

  const upcoming = meetings
    .filter((m) => m.scheduledFor && m.status === 'waiting' && new Date(m.scheduledFor).getTime() > now - 3600000)
    .sort((a, b) => new Date(a.scheduledFor) - new Date(b.scheduledFor));
  const rest = meetings.filter((m) => !upcoming.includes(m));
  const openFollowUps = followUps.filter((i) => !i.done).length;

  const copyLink = async (roomId) => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/join/${roomId}`);
      toast.success('Meeting link copied');
    } catch {
      toast.error('Could not copy the link');
    }
  };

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
            <ThemeToggle />
            <UserMenu />
          </div>
        </div>
      </header>

      <main className="relative max-w-6xl mx-auto px-6 pt-14 pb-20">
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="mb-12">
          <p className="eyebrow mb-4">{new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1 className="font-display text-4xl md:text-5xl font-semibold leading-[1.05] tracking-[-0.03em] text-ink-900">
            Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'},<br />
            <em className="text-ember-500">{user?.name?.split(' ')[0]}.</em>
          </h1>
        </motion.div>

        <div className="grid md:grid-cols-[1.4fr_1fr] gap-4 mb-14">
          <motion.button
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            onClick={() => setShowNew(true)} disabled={creating}
            whileHover={{ y: -3 }} whileTap={{ scale: 0.99 }}
            data-theme="light"
            className="relative overflow-hidden rounded-2xl p-8 text-left group bg-ember-500 text-white min-h-[220px] flex flex-col justify-between"
          >
            <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center">
              <Plus size={22} />
            </div>
            <div>
              <h3 className="font-display text-3xl font-semibold leading-none tracking-tight mb-2">New meeting</h3>
              <p className="text-white/80 text-sm">Start an instant video call</p>
            </div>
          </motion.button>

          <motion.button
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
            onClick={() => setShowJoin(true)}
            data-theme="light"
            whileHover={{ y: -3 }} whileTap={{ scale: 0.99 }}
            className="relative overflow-hidden rounded-2xl p-8 text-left group bg-[#1F2430] text-white hover:bg-[#2B3141] transition-colors min-h-[220px] flex flex-col justify-between"
          >
            <div className="flex items-start justify-between">
              <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center">
                <Link2 size={20} />
              </div>
              <ArrowUpRight size={20} className="text-white/50 group-hover:text-white transition-colors" />
            </div>
            <div>
              <h3 className="font-display text-3xl font-semibold leading-none tracking-tight mb-2">Join with a code</h3>
              <p className="text-white/60 text-sm">Enter a meeting ID or link</p>
            </div>
          </motion.button>
        </div>

        <LiveNow meetings={meetings} />

        <div className="grid grid-cols-2 md:grid-cols-4 border-y border-ink-900/10 mb-16">
          <StatsCard icon={Video}     label="Meetings" value={stats.totalMeetings} color="brand" delay={0.2} />
          <StatsCard icon={Clock}     label="Minutes"  value={stats.totalMinutes}  color="cyan"  delay={0.25} />
          <StatsCard icon={Users}     label="People met" value={stats.peopleMet} color="green" delay={0.3} />
          <StatsCard icon={BarChart2} label="Live now"     value={stats.liveNow} color="orange" delay={0.35} />
        </div>

        <section className="mb-14" aria-label="Insights">
          {upcoming[0] && <div className="mb-4"><NextUp meeting={upcoming[0]} /></div>}
          <div className="grid lg:grid-cols-[1.5fr_1fr_1fr] gap-4">
            <WeekChart week={stats.week.length ? stats.week : []} />
            <TalkShare share={stats.talkShare} meetings={stats.talkShareMeetings} avg={stats.avgMinutes} />
            <TopPeople people={stats.topPeople} />
          </div>
        </section>

        <CalendarView user={user} onChanged={reloadMeetings} />

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}>
          {upcoming.length > 0 && (
            <section className="mb-14" aria-label="Upcoming meetings">
              <div className="flex items-end justify-between mb-4">
                <h2 className="font-display text-2xl font-semibold tracking-tight text-ink-900 flex items-center gap-3">
                  <CalendarDays size={26} className="text-ember-500" /> Upcoming
                </h2>
                <span className="font-mono text-xs text-ink-400">{upcoming.length} scheduled</span>
              </div>
              <div className="border-t border-ink-900/15">
                {upcoming.map((m) => (
                  <MeetingCard key={m._id} meeting={m}
                    onJoin={(id) => navigate(`/join/${id}`)}
                    onCopy={copyLink}
                    onCalendar={addToCalendar} />
                ))}
              </div>
            </section>
          )}

          {followUps.length > 0 && (
            <section className="mb-14" aria-label="Follow-ups">
              <div className="flex items-end justify-between mb-4">
                <h2 className="font-display text-2xl font-semibold tracking-tight text-ink-900 flex items-center gap-3">
                  <CheckSquare size={26} className="text-ember-500" /> Follow-ups
                </h2>
                <span className="font-mono text-xs text-ink-400">{openFollowUps} open</span>
              </div>
              <ul className="border-t border-ink-900/15">
                {followUps.map((item) => (
                  <li key={item._id} className="border-b border-ink-900/10">
                    <label className="flex items-start gap-4 py-4 cursor-pointer group">
                      <input
                        type="checkbox"
                        checked={item.done}
                        onChange={() => toggleFollowUp(item)}
                        className="mt-1 w-4 h-4 accent-ember-500 flex-shrink-0"
                      />
                      <span className="flex-1 min-w-0">
                        <span className={`block text-sm ${item.done ? 'line-through text-ink-400' : 'text-ink-900'}`}>{item.text}</span>
                        <span className="block text-xs text-ink-400 mt-1">From {item.meetingTitle}</span>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="flex items-end justify-between mb-4">
            <h2 className="font-display text-2xl font-semibold tracking-tight text-ink-900">Your meetings</h2>
            <span className="font-mono text-xs text-ink-400">{rest.length} total</span>
          </div>
          {loading ? (
            <div className="flex justify-center py-16">
              <div className="w-7 h-7 border-2 border-ink-900/15 border-t-ember-500 rounded-full animate-spin" />
            </div>
          ) : rest.length === 0 ? (
            <div className="border border-dashed border-ink-900/20 rounded-2xl p-16 text-center">
              <p className="font-display text-2xl font-semibold text-ink-900 mb-2">Nothing here yet</p>
              <p className="text-ink-500 text-sm">Start your first meeting and it will show up here.</p>
            </div>
          ) : (
            <div className="border-t border-ink-900/15">
              {rest.map((m) => (
                <MeetingCard key={m._id} meeting={m}
                  onJoin={(id) => navigate(`/join/${id}`)}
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
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center px-4"
            onClick={(e) => e.target === e.currentTarget && closeNew()}
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.96, opacity: 0, y: 10 }}
              className="bg-paper-100 shadow-lift rounded-2xl p-8 w-full max-w-md"
            >
              <div className="flex justify-between items-start mb-7">
                <div>
                  <p className="eyebrow mb-2">{mode === 'now' ? 'Instant call' : 'Plan ahead'}</p>
                  <h3 className="font-display text-2xl font-semibold leading-none tracking-tight text-ink-900">New meeting</h3>
                </div>
                <button onClick={closeNew} aria-label="Close" className="w-9 h-9 rounded-full text-ink-500 hover:text-ink-900 hover:bg-ink-900/[0.07] flex items-center justify-center transition-colors"><X size={18} /></button>
              </div>
              <div className="grid grid-cols-2 p-1 rounded-full bg-ink-900/[0.07] mb-5" role="tablist" aria-label="When">
                {[['now', 'Start now'], ['later', 'Schedule']].map(([id, label]) => (
                  <button key={id} role="tab" aria-selected={mode === id} onClick={() => setMode(id)}
                    className={`py-2 rounded-full text-[13px] font-medium transition-all ${mode === id ? 'bg-paper-50 text-ink-900 shadow-soft' : 'text-ink-500 hover:text-ink-900'}`}>
                    {label}
                  </button>
                ))}
              </div>
              <input
                type="text" value={newTitle} onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Meeting title (optional)" className="input-field mb-4" maxLength={100}
                onKeyDown={(e) => e.key === 'Enter' && createMeeting()}
              />
              {mode === 'later' && (
                <>
                  <div className="grid grid-cols-2 gap-3 mb-4">
                    <input type="date" value={date} min={new Date().toISOString().slice(0, 10)} onChange={(e) => setDate(e.target.value)}
                      className="input-field" aria-label="Date" />
                    <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="input-field" aria-label="Time" />
                  </div>
                  <textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={300}
                    placeholder="Agenda or notes (optional)" className="input-field mb-4 min-h-[80px] resize-none" />
                </>
              )}
              <button onClick={createMeeting} disabled={creating} className="btn-accent w-full py-3.5">
                {creating ? 'Creating...' : mode === 'now' ? 'Start meeting' : 'Schedule meeting'}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showJoin && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center px-4"
            onClick={(e) => e.target === e.currentTarget && setShowJoin(false)}
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.96, opacity: 0, y: 10 }}
              className="bg-paper-100 shadow-lift rounded-2xl p-8 w-full max-w-md"
            >
              <div className="flex justify-between items-start mb-7">
                <div>
                  <p className="eyebrow mb-2">Enter room</p>
                  <h3 className="font-display text-2xl font-semibold leading-none tracking-tight text-ink-900">Join meeting</h3>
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
