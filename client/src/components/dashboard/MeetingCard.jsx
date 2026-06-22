import React from 'react';
import { motion } from 'framer-motion';
import { Clock, Users, Calendar, Video } from 'lucide-react';

const STATUS_STYLES = {
  active:  'bg-green-500/20 text-green-400 border border-green-500/30',
  ended:   'bg-dark-400 text-white/40 border border-white/10',
  waiting: 'bg-brand-500/20 text-brand-400 border border-brand-500/30',
};

export default function MeetingCard({ meeting, onJoin }) {
  const isActive = meeting.status === 'active' || meeting.status === 'waiting';

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass rounded-2xl p-4 flex items-center gap-4 hover:bg-white/8 transition-colors group"
    >
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0
        ${isActive ? 'bg-brand-600/30' : 'bg-dark-500'}`}>
        <Video size={20} className={isActive ? 'text-brand-400' : 'text-white/30'} />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <p className="font-semibold text-white truncate">{meeting.title}</p>
          <span className={`text-xs px-2 py-0.5 rounded-full flex-shrink-0 ${STATUS_STYLES[meeting.status]}`}>
            {meeting.status}
          </span>
        </div>
        <div className="flex items-center gap-3 text-white/40 text-xs">
          <span className="flex items-center gap-1">
            <Calendar size={11} /> {new Date(meeting.createdAt).toLocaleDateString()}
          </span>
          <span className="flex items-center gap-1">
            <Users size={11} /> {meeting.participants?.length || 0} joined
          </span>
          {meeting.duration > 0 && (
            <span className="flex items-center gap-1">
              <Clock size={11} /> {meeting.duration} min
            </span>
          )}
        </div>
      </div>

      {isActive && (
        <motion.button
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.96 }}
          onClick={() => onJoin(meeting.roomId)}
          className="btn-primary py-2 px-4 text-sm flex-shrink-0"
        >
          Join
        </motion.button>
      )}
    </motion.div>
  );
}