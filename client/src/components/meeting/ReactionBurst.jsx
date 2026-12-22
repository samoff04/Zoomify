import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useMeetingStore } from '../../store/meetingStore.js';

export const EMOJIS = ['👍', '❤️', '😂', '🎉', '👏', '🔥', '😮', '🚀'];

export default function ReactionBurst() {
  const { reactions } = useMeetingStore();

  return (
    <div className="fixed bottom-28 left-1/2 -translate-x-1/2 pointer-events-none z-50 w-64">
      <AnimatePresence>
        {reactions.map((r) => (
          <motion.div
            key={r.id}
            initial={{ opacity: 1, y: 0, x: Math.random() * 80 - 40, scale: 0.5 }}
            animate={{ opacity: 0, y: -140, x: Math.random() * 120 - 60, scale: 1.4 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 2.5, ease: 'easeOut' }}
            className="absolute bottom-0 left-1/2 flex flex-col items-center"
          >
            <span className="text-4xl drop-shadow-[0_6px_14px_rgba(0,0,0,0.45)]">{r.emoji}</span>
            <span className="text-paper-50 text-[10px] font-medium mt-1.5 bg-ink-950/80 backdrop-blur px-2.5 py-0.5 rounded-full">
              {r.userName}
            </span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

export function ReactionPicker({ socket, roomId, onClose }) {
  const { addReaction } = useMeetingStore();

  const sendReaction = (emoji) => {
    const reaction = { id: Date.now().toString(), emoji, userName: 'You' };
    addReaction(reaction);
    socket?.emit('reaction:send', { roomId, emoji });
    onClose();
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.92, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.92, y: 10 }}
      className="absolute bottom-[5rem] left-1/2 -translate-x-1/2 dark-glass rounded-full p-1.5
                 flex gap-0.5 shadow-dark z-50"
    >
      {EMOJIS.map((emoji) => (
        <motion.button
          key={emoji}
          whileHover={{ scale: 1.3, y: -4 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => sendReaction(emoji)}
          className="text-2xl w-11 h-11 flex items-center justify-center rounded-full
                     hover:bg-white/10 transition-colors"
        >
          {emoji}
        </motion.button>
      ))}
    </motion.div>
  );
}
