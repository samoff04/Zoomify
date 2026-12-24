import React from 'react';
import { motion } from 'framer-motion';
import { Clock, Users, ArrowUpRight, Link2, CalendarPlus, Video } from 'lucide-react';

const STATUS_STYLES = {
  active:  'text-moss-500 bg-moss-500/10',
  ended:   'text-ink-400 bg-ink-900/[0.05]',
  waiting: 'text-ember-600 bg-ember-500/10',
};

const DOT_STYLES = {
  active: 'bg-moss-500 animate-pulse-soft',
  ended: 'bg-ink-300',
  waiting: 'bg-ember-500 animate-pulse-soft',
};

export default function MeetingCard({ meeting, onJoin, onCopy, onCalendar }) {
  const isActive = meeting.status === 'active' || meeting.status === 'waiting';
  const scheduled = meeting.scheduledFor && meeting.status === 'waiting' ? new Date(meeting.scheduledFor) : null;
  const date = scheduled || new Date(meeting.createdAt);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="group grid grid-cols-[auto_1fr_auto] items-center gap-5 py-5 border-t border-ink-900/10 first:border-t-0"
    >
      <div className="w-14 text-center leading-none">
        <p className="font-display text-2xl font-semibold text-ink-900">{date.getDate()}</p>
        <p className="font-mono text-[10px] uppercase tracking-widest text-ink-400 mt-1">
          {date.toLocaleDateString(undefined, { month: 'short' })}
        </p>
      </div>

      <div className="min-w-0">
        <div className="flex items-center gap-3 mb-1.5">
          <p className="text-ink-900 font-medium truncate">{meeting.title}</p>
          <span className={`inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider px-2.5 py-1 rounded-full flex-shrink-0 ${STATUS_STYLES[meeting.status]}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${DOT_STYLES[meeting.status]}`} />
            {meeting.status}
          </span>
        </div>
        <div className="flex items-center gap-4 text-ink-400 text-xs">
          <span className="flex items-center gap-1.5">
            <Users size={12} /> {meeting.participants?.length || 0} joined
          </span>
          {scheduled && (
            <span className="flex items-center gap-1.5 text-ember-600">
              <Clock size={12} /> {scheduled.toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' })}
            </span>
          )}
          {meeting.duration > 0 && (
            <span className="flex items-center gap-1.5">
              <Clock size={12} /> {meeting.duration} min
            </span>
          )}
          {!isActive && (
            <span className="flex items-center gap-1.5">
              <Video size={12} /> Completed
            </span>
          )}
        </div>
      </div>

      {isActive ? (
        <div className="flex items-center gap-2">
          {scheduled && onCalendar && (
            <button
              onClick={() => onCalendar(meeting)}
              title="Add to calendar"
              aria-label="Add to calendar"
              className="w-10 h-10 rounded-full border border-ink-900/15 text-ink-600 hover:text-ink-900 hover:border-ink-900/40 flex items-center justify-center transition-colors"
            >
              <CalendarPlus size={15} />
            </button>
          )}
          {onCopy && (
            <button
              onClick={() => onCopy(meeting.roomId)}
              title="Copy invite link"
              aria-label="Copy invite link"
              className="w-10 h-10 rounded-full border border-ink-900/15 text-ink-600 hover:text-ink-900 hover:border-ink-900/40 flex items-center justify-center transition-colors"
            >
              <Link2 size={15} />
            </button>
          )}
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={() => onJoin(meeting.roomId)}
            className="btn-primary py-2 px-5 text-sm"
          >
            Join <ArrowUpRight size={14} />
          </motion.button>
        </div>
      ) : (
        <span className="w-[84px]" />
      )}
    </motion.div>
  );
}
