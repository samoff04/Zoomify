import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Radio, ArrowRight, CalendarClock, Mic, Timer } from 'lucide-react';
import UserAvatar from '../ui/UserAvatar.jsx';

const pad = (n) => String(n).padStart(2, '0');

function useTick(ms = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

export function LiveNow({ meetings }) {
  const live = meetings.filter((m) => m.status === 'active');
  if (!live.length) return null;
  return (
    <div className="mb-4 space-y-2">
      {live.map((m) => (
        <motion.div key={m._id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between gap-4 rounded-2xl border border-moss-500/30 bg-moss-500/10 px-5 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full rounded-full bg-moss-500 opacity-60 animate-ping" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-moss-500" />
            </span>
            <div className="min-w-0">
              <p className="text-ink-900 font-medium truncate">{m.title}</p>
              <p className="text-ink-500 text-[13px]">In progress now</p>
            </div>
          </div>
          <Link to={`/join/${m.roomId}`} className="btn-primary py-2 px-5 text-sm flex-shrink-0">Rejoin <ArrowRight size={14} /></Link>
        </motion.div>
      ))}
    </div>
  );
}

export function NextUp({ meeting }) {
  const now = useTick(1000);
  if (!meeting) return null;
  const diff = new Date(meeting.scheduledFor).getTime() - now;
  const ready = diff <= 5 * 60000;
  let label;
  if (diff <= 0) label = 'Starting now';
  else {
    const s = Math.floor(diff / 1000);
    const d = Math.floor(s / 86400);
    const h = Math.floor((s % 86400) / 3600);
    const m = Math.floor((s % 3600) / 60);
    label = d > 0 ? `${d}d ${h}h ${pad(m)}m` : `${pad(h)}:${pad(m)}:${pad(s % 60)}`;
  }
  return (
    <div className="card flex items-center justify-between gap-4 !p-5">
      <div className="flex items-center gap-4 min-w-0">
        <span className="w-11 h-11 rounded-xl bg-ember-500/10 text-ember-500 flex items-center justify-center flex-shrink-0"><CalendarClock size={20} /></span>
        <div className="min-w-0">
          <p className="text-[13px] text-ink-500">Next meeting</p>
          <p className="text-ink-900 font-medium truncate">{meeting.title}</p>
        </div>
      </div>
      <div className="flex items-center gap-4 flex-shrink-0">
        <span className="font-mono text-xl text-ink-900 tabular-nums">{label}</span>
        {ready && <Link to={`/join/${meeting.roomId}`} className="btn-accent py-2 px-5 text-sm">Join</Link>}
      </div>
    </div>
  );
}

export function WeekChart({ week }) {
  const max = Math.max(10, ...week.map((d) => d.minutes));
  const total = week.reduce((a, d) => a + d.minutes, 0);
  return (
    <div className="card h-full">
      <div className="flex items-end justify-between mb-6">
        <div>
          <p className="text-[13px] text-ink-500 mb-1">Last 7 days</p>
          <p className="font-display text-3xl font-semibold text-ink-900 leading-none">{total} <span className="text-base font-medium text-ink-500">min in meetings</span></p>
        </div>
      </div>
      <div className="flex items-end gap-3 h-36">
        {week.map((d, i) => {
          const date = new Date(d.date);
          const isToday = i === week.length - 1;
          return (
            <div key={d.date} className="flex-1 flex flex-col items-center gap-2 h-full justify-end" title={`${d.minutes} min, ${d.meetings} meeting${d.meetings === 1 ? '' : 's'}`}>
              <motion.div
                initial={{ height: 0 }} animate={{ height: `${Math.max(4, (d.minutes / max) * 100)}%` }}
                transition={{ duration: 0.7, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }}
                className={`w-full rounded-lg ${d.minutes ? (isToday ? 'bg-ember-500' : 'bg-ink-900/80') : 'bg-ink-900/[0.07]'}`}
              />
              <span className={`text-[11px] ${isToday ? 'text-ink-900 font-semibold' : 'text-ink-400'}`}>
                {date.toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 3)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function TalkShare({ share, meetings, avg }) {
  const value = share ?? 0;
  const r = 38;
  const c = 2 * Math.PI * r;
  let hint = 'Speak in a meeting with captions or voice activity to see this.';
  if (share !== null) {
    if (share > 60) hint = 'You do most of the talking. Leave room for others.';
    else if (share < 15) hint = 'You mostly listen. Your voice may be missed.';
    else hint = 'A balanced share of the conversation.';
  }
  return (
    <div className="card h-full">
      <p className="text-[13px] text-ink-500 mb-4 flex items-center gap-2"><Mic size={14} /> Your talk share</p>
      <div className="flex items-center gap-5">
        <div className="relative w-24 h-24 flex-shrink-0">
          <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
            <circle cx="50" cy="50" r={r} fill="none" strokeWidth="10" className="stroke-ink-900/[0.08]" />
            <motion.circle cx="50" cy="50" r={r} fill="none" strokeWidth="10" strokeLinecap="round" stroke="#FF5A2D"
              strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c - (c * value) / 100 }}
              transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }} />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center font-display text-xl font-semibold text-ink-900">{share === null ? '–' : `${share}%`}</span>
        </div>
        <p className="text-ink-500 text-sm leading-relaxed">{hint}</p>
      </div>
      <div className="flex items-center gap-2 mt-5 pt-4 border-t border-ink-900/10 text-[13px] text-ink-500">
        <Timer size={14} /> Average meeting <span className="text-ink-900 font-medium">{avg} min</span>
        {meetings > 0 && <span className="ml-auto">{meetings} measured</span>}
      </div>
    </div>
  );
}

export function TopPeople({ people }) {
  return (
    <div className="card h-full">
      <p className="text-[13px] text-ink-500 mb-4 flex items-center gap-2"><Radio size={14} /> People you meet most</p>
      {people.length === 0 ? (
        <p className="text-ink-500 text-sm">Meet someone and they will show up here.</p>
      ) : (
        <ul className="space-y-3">
          {people.map((p) => (
            <li key={p.userId || p.name} className="flex items-center gap-3">
              <UserAvatar name={p.name} src={p.avatar} className="w-9 h-9 text-sm" />
              <span className="text-ink-900 text-sm font-medium flex-1 truncate">{p.name}</span>
              <span className="text-ink-500 text-[13px]">{p.meetings} {p.meetings === 1 ? 'meeting' : 'meetings'}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
