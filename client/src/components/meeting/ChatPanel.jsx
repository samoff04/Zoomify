import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowUp, X } from 'lucide-react';
import { useMeetingStore } from '../../store/meetingStore.js';

export default function ChatPanel({ socket, roomId, userName, onClose }) {
  const { messages, addMessage } = useMeetingStore();
  const [input, setInput] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    if (!socket) return;
    const handler = (msg) => addMessage(msg);
    socket.on('chat:message', handler);
    return () => socket.off('chat:message', handler);
  }, [socket, addMessage]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = () => {
    const msg = input.trim();
    if (!msg || !socket) return;
    socket.emit('chat:message', { roomId, message: msg });
    setInput('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  };

  return (
    <motion.div
      initial={{ x: 320, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 320, opacity: 0 }}
      transition={{ type: 'spring', damping: 25 }}
      className="bg-paper-100 text-ink-900 shadow-dark flex flex-col h-full rounded-[22px] overflow-hidden"
      style={{ width: 340 }}
    >
      <div className="flex items-center justify-between px-5 pt-5 pb-4">
        <div>
          <p className="eyebrow mb-1.5">In this call</p>
          <h3 className="font-display text-[28px] leading-none text-ink-900">Chat</h3>
        </div>
        <button onClick={onClose} aria-label="Close chat" className="w-8 h-8 rounded-full text-ink-500 hover:text-ink-900 hover:bg-ink-900/[0.07] flex items-center justify-center transition-colors">
          <X size={17} />
        </button>
      </div>

      <div className="mx-5 border-t border-ink-900/10" />

      <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
        <AnimatePresence initial={false}>
          {messages.length === 0 && (
            <div className="text-center mt-12">
              <p className="font-display text-2xl text-ink-900 mb-1">Quiet in here</p>
              <p className="text-ink-500 text-[13px]">Say something to get it going.</p>
            </div>
          )}
          {messages.map((msg) => {
            const isOwn = msg.sender === userName;
            return (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}
              >
                {!isOwn && (
                  <span className="text-[11px] text-ink-500 mb-1 ml-1 font-medium">{msg.sender}</span>
                )}
                <div className={`max-w-[88%] px-4 py-2.5 text-[13px] leading-relaxed break-words
                  ${isOwn
                    ? 'bg-ink-900 text-paper-50 rounded-[18px] rounded-br-md'
                    : 'bg-paper-50 border border-ink-900/10 text-ink-800 rounded-[18px] rounded-bl-md'}`}
                >
                  {msg.message}
                </div>
                <span className="font-mono text-[10px] text-ink-400 mt-1 mx-1">
                  {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </motion.div>
            );
          })}
        </AnimatePresence>
        <div ref={bottomRef} />
      </div>

      <div className="px-5 py-4 border-t border-ink-900/10">
        <div className="flex items-center gap-2 bg-paper-50 border border-ink-900/15 rounded-full pl-4 pr-1.5 py-1.5 focus-within:border-ink-900 focus-within:ring-4 focus-within:ring-ink-900/10 transition-all">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a message..."
            maxLength={500}
            className="flex-1 min-w-0 bg-transparent text-ink-900 text-[13px] placeholder-ink-400/70 focus:outline-none"
          />
          <button
            onClick={sendMessage}
            disabled={!input.trim()}
            aria-label="Send message"
            className="w-9 h-9 bg-ember-500 hover:bg-ember-600 disabled:bg-ink-900/15
                       rounded-full flex items-center justify-center transition-all
                       disabled:cursor-not-allowed active:scale-95 flex-shrink-0"
          >
            <ArrowUp size={16} className="text-white" />
          </button>
        </div>
      </div>
    </motion.div>
  );
}
