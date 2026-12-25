import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Plus, Pencil, Trash2, Link2, Video, X, Clock, CalendarDays } from 'lucide-react';
import toast from 'react-hot-toast';
import { createMeetingAPI, getCalendarAPI, updateMeetingAPI, deleteMeetingAPI } from '../../api/meeting.api.js';

const DAY = 86400000;
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const startOfDay = (d) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};
const addDays = (d, n) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};
const keyOf = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const pad = (n) => String(n).padStart(2, '0');
const toDateInput = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const toTimeInput = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const fmtTime = (d) => d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
const fmtShort = (d) => {
  const h = d.getHours();
  const m = d.getMinutes();
  return `${h % 12 || 12}${m ? `:${pad(m)}` : ''}${h < 12 ? 'a' : 'p'}`;
};
const isPast = (d) => d.getTime() < Date.now() - 60000;
const whenOf = (m) => new Date(m.scheduledFor || m.createdAt);

const CHIP = {
  waiting: 'bg-ember-500/12 text-ember-600 border-ember-500/25',
  active: 'bg-moss-500/15 text-moss-500 border-moss-500/30',
  ended: 'bg-ink-900/[0.06] text-ink-500 border-ink-900/10',
};
const DOT = { waiting: 'bg-ember-500', active: 'bg-moss-500', ended: 'bg-ink-300' };

function EventEditor({ state, onClose, onSaved }) {
  const editing = state.mode === 'edit';
  const base = editing ? whenOf(state.meeting) : state.date;
  const [title, setTitle] = useState(editing ? state.meeting.title : '');
  const [date, setDate] = useState(toDateInput(base));
  const [time, setTime] = useState(editing ? toTimeInput(base) : state.time);
  const [description, setDescription] = useState(editing ? state.meeting.description || '' : '');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!date || !time) return toast.error('Pick a date and time');
    const when = new Date(`${date}T${time}`);
    if (Number.isNaN(when.getTime()) || isPast(when)) return toast.error('Choose a time in the future');
    setSaving(true);
    try {
      const payload = { title: title.trim() || 'Scheduled meeting', description: description.trim(), scheduledFor: when.toISOString() };
      if (editing) await updateMeetingAPI(state.meeting.roomId, payload);
      else await createMeetingAPI(payload);
      toast.success(editing ? 'Meeting updated' : 'Meeting scheduled');
      onSaved(when);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not save meeting');
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center px-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}>
      <motion.div initial={{ scale: 0.96, opacity: 0, y: 10 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.96, opacity: 0, y: 10 }}
        className="bg-paper-100 shadow-lift rounded-2xl p-8 w-full max-w-md">
        <div className="flex justify-between items-start mb-6">
          <div>
            <p className="eyebrow mb-2">{editing ? 'Reschedule' : 'Plan ahead'}</p>
            <h3 className="font-display text-2xl font-semibold leading-none tracking-tight text-ink-900">{editing ? 'Edit meeting' : 'Schedule meeting'}</h3>
          </div>
          <button onClick={onClose} aria-label="Close" className="w-9 h-9 rounded-full text-ink-500 hover:text-ink-900 hover:bg-ink-900/[0.07] flex items-center justify-center transition-colors"><X size={18} /></button>
        </div>
        <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100}
          placeholder="Meeting title" className="input-field mb-4" aria-label="Meeting title" />
        <div className="grid grid-cols-2 gap-3 mb-4">
          <input type="date" value={date} min={toDateInput(new Date())} onChange={(e) => setDate(e.target.value)} className="input-field" aria-label="Date" />
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="input-field" aria-label="Time" />
        </div>
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={300}
          placeholder="Agenda or notes (optional)" className="input-field mb-5 min-h-[80px] resize-none" />
        <button onClick={save} disabled={saving} className="btn-accent w-full py-3.5">
          {saving ? 'Saving...' : editing ? 'Save changes' : 'Schedule meeting'}
        </button>
      </motion.div>
    </motion.div>
  );
}

export default function CalendarView({ user, onChanged }) {
  const today = useMemo(() => startOfDay(new Date()), []);
  const [cursor, setCursor] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = useState(today);
  const [meetings, setMeetings] = useState([]);
  const [editor, setEditor] = useState(null);
  const [dragOver, setDragOver] = useState(null);
  const [confirmId, setConfirmId] = useState(null);
  const [tick, setTick] = useState(0);

  const gridStart = useMemo(() => addDays(cursor, -cursor.getDay()), [cursor]);
  const cells = useMemo(() => Array.from({ length: 42 }, (_, i) => addDays(gridStart, i)), [gridStart]);

  useEffect(() => {
    let alive = true;
    const from = gridStart.toISOString();
    const to = addDays(gridStart, 42).toISOString();
    getCalendarAPI(from, to)
      .then((res) => { if (alive) setMeetings(res.data.meetings || []); })
      .catch(() => {});
    return () => { alive = false; };
  }, [gridStart, tick]);

  useEffect(() => {
    const t = setInterval(() => { if (!document.hidden) setTick((p) => p + 1); }, 30000);
    return () => clearInterval(t);
  }, []);

  const byDay = useMemo(() => {
    const map = new Map();
    meetings.forEach((m) => {
      const k = keyOf(whenOf(m));
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(m);
    });
    map.forEach((list) => list.sort((a, b) => whenOf(a) - whenOf(b)));
    return map;
  }, [meetings]);

  const userId = String(user?._id || user?.id || '');
  const canEdit = (m) => m.status === 'waiting' && String(m.host?._id || m.host) === userId;
  const refresh = useCallback(() => { setTick((p) => p + 1); onChanged?.(); }, [onChanged]);

  const goMonth = (n) => setCursor((c) => new Date(c.getFullYear(), c.getMonth() + n, 1));
  const goToday = () => { setCursor(new Date(today.getFullYear(), today.getMonth(), 1)); setSelected(today); };

  const defaultTime = (day) => {
    if (keyOf(day) !== keyOf(today)) return '09:00';
    const n = new Date();
    n.setHours(n.getHours() + 1, 0, 0, 0);
    return toTimeInput(n);
  };

  const openCreate = (day) => {
    if (day < today) return toast.error('Pick today or a future day');
    setEditor({ mode: 'create', date: day, time: defaultTime(day) });
  };

  const reschedule = async (roomId, day) => {
    const m = meetings.find((x) => x.roomId === roomId);
    if (!m || !canEdit(m)) return;
    const old = whenOf(m);
    const next = new Date(day);
    next.setHours(old.getHours(), old.getMinutes(), 0, 0);
    if (keyOf(next) === keyOf(old)) return;
    if (isPast(next)) return toast.error('That time has already passed today');
    const previous = meetings;
    setMeetings((prev) => prev.map((x) => (x.roomId === roomId ? { ...x, scheduledFor: next.toISOString() } : x)));
    setSelected(startOfDay(next));
    try {
      await updateMeetingAPI(roomId, { scheduledFor: next.toISOString() });
      toast.success(`Moved to ${next.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}`);
      onChanged?.();
    } catch (err) {
      setMeetings(previous);
      toast.error(err.response?.data?.message || 'Could not move meeting');
    }
  };

  const cancelMeeting = async (m) => {
    setConfirmId(null);
    try {
      await deleteMeetingAPI(m.roomId);
      setMeetings((prev) => prev.filter((x) => x.roomId !== m.roomId));
      toast.success('Meeting cancelled');
      onChanged?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not cancel meeting');
    }
  };

  const copyLink = async (m) => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/join/${m.roomId}`);
      toast.success('Invite link copied');
    } catch {
      toast.error('Could not copy link');
    }
  };

  const dayMeetings = byDay.get(keyOf(selected)) || [];
  const monthLabel = cursor.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  const selectedPast = selected < today;

  return (
    <section className="mb-14" aria-label="Calendar">
      <div className="flex items-end justify-between mb-4">
        <h2 className="font-display text-2xl font-semibold tracking-tight text-ink-900 flex items-center gap-3">
          <CalendarDays size={26} className="text-ember-500" /> Calendar
        </h2>
        <button onClick={() => openCreate(selectedPast ? today : selected)} className="btn-primary py-2 px-5 text-sm">
          <Plus size={15} /> Schedule
        </button>
      </div>

      <div className="grid lg:grid-cols-[1.7fr_1fr] gap-4">
        <div className="card !p-5">
          <div className="flex items-center justify-between mb-4">
            <p className="font-display text-xl font-semibold text-ink-900" aria-live="polite">{monthLabel}</p>
            <div className="flex items-center gap-1.5">
              <button onClick={goToday} className="btn-ghost py-1.5 px-4 text-[13px]">Today</button>
              <button onClick={() => goMonth(-1)} aria-label="Previous month" className="w-9 h-9 rounded-full border border-ink-900/15 text-ink-700 hover:bg-ink-900/[0.06] flex items-center justify-center transition-colors"><ChevronLeft size={16} /></button>
              <button onClick={() => goMonth(1)} aria-label="Next month" className="w-9 h-9 rounded-full border border-ink-900/15 text-ink-700 hover:bg-ink-900/[0.06] flex items-center justify-center transition-colors"><ChevronRight size={16} /></button>
            </div>
          </div>

          <div className="grid grid-cols-7 text-center mb-1">
            {WEEKDAYS.map((d) => <span key={d} className="text-[12px] font-medium text-ink-400 py-1.5">{d}</span>)}
          </div>

          <div className="grid grid-cols-7 gap-1" role="grid" aria-label={monthLabel}>
            {cells.map((day) => {
              const k = keyOf(day);
              const list = byDay.get(k) || [];
              const inMonth = day.getMonth() === cursor.getMonth();
              const isToday = k === keyOf(today);
              const isSel = k === keyOf(selected);
              const droppable = day >= today;
              return (
                <button
                  key={k}
                  type="button"
                  role="gridcell"
                  aria-selected={isSel}
                  aria-label={`${day.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}, ${list.length} meeting${list.length === 1 ? '' : 's'}`}
                  onClick={() => setSelected(day)}
                  onDoubleClick={() => openCreate(day)}
                  onDragOver={(e) => { if (droppable) { e.preventDefault(); setDragOver(k); } }}
                  onDragLeave={() => setDragOver((p) => (p === k ? null : p))}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOver(null);
                    const id = e.dataTransfer.getData('text/plain');
                    if (id && droppable) reschedule(id, day);
                  }}
                  className={`relative min-h-[56px] sm:min-h-[88px] rounded-xl p-1.5 text-left align-top flex flex-col gap-1 transition-colors border ${
                    dragOver === k ? 'border-ember-500 bg-ember-500/10'
                      : isSel ? 'border-ink-900/40 bg-paper-200'
                        : 'border-transparent hover:bg-ink-900/[0.04]'
                  } ${inMonth ? '' : 'opacity-45'}`}
                >
                  <span className={`self-start w-6 h-6 rounded-full text-[12px] font-medium flex items-center justify-center ${
                    isToday ? 'bg-ember-500 text-white' : 'text-ink-800'
                  }`}>{day.getDate()}</span>

                  <span className="hidden sm:flex flex-col gap-1 min-w-0">
                    {list.slice(0, 2).map((m) => {
                      const editable = canEdit(m) && day >= today;
                      return (
                        <span
                          key={m.roomId}
                          draggable={editable}
                          onDragStart={(e) => { e.dataTransfer.setData('text/plain', m.roomId); e.dataTransfer.effectAllowed = 'move'; }}
                          title={editable ? `${m.title}. Drag to another day to reschedule` : m.title}
                          className={`truncate text-[11px] leading-tight rounded-md border px-1.5 py-1 ${CHIP[m.status]} ${editable ? 'cursor-grab active:cursor-grabbing' : ''}`}
                        >
                          <b className="font-semibold">{fmtShort(whenOf(m))}</b> {m.title}
                        </span>
                      );
                    })}
                    {list.length > 2 && <span className="text-[11px] text-ink-500 px-1">+{list.length - 2} more</span>}
                  </span>

                  {list.length > 0 && (
                    <span className="sm:hidden flex gap-1 mt-auto">
                      {list.slice(0, 3).map((m) => <span key={m.roomId} className={`w-1.5 h-1.5 rounded-full ${DOT[m.status]}`} />)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-4 pt-4 border-t border-ink-900/10 text-[12px] text-ink-500">
            <span className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-ember-500" /> Scheduled</span>
            <span className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-moss-500" /> Live</span>
            <span className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-ink-300" /> Past</span>
            <span className="ml-auto hidden sm:inline">Drag a scheduled meeting to another day to move it. Double-click a day to add one.</span>
          </div>
        </div>

        <div className="card !p-5 flex flex-col">
          <div className="flex items-start justify-between mb-4">
            <div>
              <p className="text-[13px] text-ink-500">{keyOf(selected) === keyOf(today) ? 'Today' : selectedPast ? 'Past day' : 'Selected day'}</p>
              <p className="font-display text-xl font-semibold text-ink-900">
                {selected.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}
              </p>
            </div>
            {!selectedPast && (
              <button onClick={() => openCreate(selected)} aria-label="Schedule a meeting on this day"
                className="w-9 h-9 rounded-full bg-ember-500 text-white flex items-center justify-center hover:bg-ember-600 transition-colors flex-shrink-0">
                <Plus size={16} />
              </button>
            )}
          </div>

          {dayMeetings.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-10">
              <span className="w-12 h-12 rounded-2xl bg-ink-900/[0.05] text-ink-400 flex items-center justify-center mb-3"><CalendarDays size={20} /></span>
              <p className="text-ink-900 text-sm font-medium mb-1">Nothing on this day</p>
              <p className="text-ink-500 text-[13px]">{selectedPast ? 'No meetings were held.' : 'Add a meeting with the plus button.'}</p>
            </div>
          ) : (
            <ul className="space-y-2.5 overflow-y-auto max-h-[420px] -mr-1 pr-1">
              <AnimatePresence initial={false}>
                {dayMeetings.map((m) => (
                  <motion.li key={m.roomId} layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }}
                    className="rounded-xl border border-ink-900/10 p-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-ink-900 text-sm font-medium truncate">{m.title}</p>
                        <p className="flex items-center gap-1.5 text-[12px] text-ink-500 mt-1">
                          <Clock size={12} /> {fmtTime(whenOf(m))}
                          {m.duration > 0 && <span>· {m.duration} min</span>}
                        </p>
                      </div>
                      <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full capitalize flex-shrink-0 ${CHIP[m.status]} border`}>
                        {m.status === 'waiting' ? 'scheduled' : m.status === 'active' ? 'live' : 'ended'}
                      </span>
                    </div>
                    {m.description && <p className="text-[12px] text-ink-500 mt-2 line-clamp-2">{m.description}</p>}

                    {confirmId === m.roomId ? (
                      <div className="flex items-center gap-2 mt-3">
                        <span className="text-[12px] text-ink-700 mr-auto">Cancel this meeting?</span>
                        <button onClick={() => setConfirmId(null)} className="btn-ghost py-1.5 px-3 text-[12px]">Keep</button>
                        <button onClick={() => cancelMeeting(m)} className="btn-danger py-1.5 px-3 text-[12px]">Cancel meeting</button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 mt-3">
                        {m.status !== 'ended' && (
                          <Link to={`/join/${m.roomId}`} className="btn-primary py-1.5 px-4 text-[12px]"><Video size={13} /> {m.status === 'active' ? 'Join' : 'Start'}</Link>
                        )}
                        {m.status !== 'ended' && (
                          <button onClick={() => copyLink(m)} aria-label="Copy invite link" title="Copy invite link"
                            className="w-8 h-8 rounded-full border border-ink-900/15 text-ink-600 hover:bg-ink-900/[0.06] flex items-center justify-center transition-colors"><Link2 size={13} /></button>
                        )}
                        {canEdit(m) && (
                          <>
                            <button onClick={() => setEditor({ mode: 'edit', meeting: m })} aria-label="Edit meeting" title="Edit"
                              className="w-8 h-8 rounded-full border border-ink-900/15 text-ink-600 hover:bg-ink-900/[0.06] flex items-center justify-center transition-colors"><Pencil size={13} /></button>
                            <button onClick={() => setConfirmId(m.roomId)} aria-label="Cancel meeting" title="Cancel meeting"
                              className="w-8 h-8 rounded-full border border-ink-900/15 text-ember-600 hover:bg-ember-500/10 flex items-center justify-center transition-colors"><Trash2 size={13} /></button>
                          </>
                        )}
                      </div>
                    )}
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </div>
      </div>

      <AnimatePresence>
        {editor && (
          <EventEditor
            key={editor.mode + (editor.meeting?.roomId || '')}
            state={editor}
            onClose={() => setEditor(null)}
            onSaved={(when) => { setEditor(null); setSelected(startOfDay(when)); setCursor(new Date(when.getFullYear(), when.getMonth(), 1)); refresh(); }}
          />
        )}
      </AnimatePresence>
    </section>
  );
}
