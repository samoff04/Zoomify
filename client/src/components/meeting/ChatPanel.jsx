import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, X } from 'lucide-react';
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
      className="glass-dark flex flex-col h-full rounded-2xl overflow-hidden"
      style={{ width: 320 }}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/8">
        <h3 className="font-semibold text-white">Meeting Chat</h3>
        <button onClick={onClose} className="text-white/40 hover:text-white transition-colors">
          <X size={18} />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        <AnimatePresence initial={false}>
          {messages.length === 0 && (
            <div className="text-center text-white/30 text-sm mt-8">
              <p>No messages yet</p>
              <p className="text-xs mt-1">Start the conversation!</p>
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
                  <span className="text-xs text-white/40 mb-1 ml-2">{msg.sender}</span>
                )}
                <div className={`max-w-[80%] px-3 py-2 rounded-2xl text-sm leading-relaxed
                  ${isOwn
                    ? 'bg-brand-600 text-white rounded-br-sm'
                    : 'bg-dark-500 text-white/90 rounded-bl-sm'}`}
                >
                  {msg.message}
                </div>
                <span className="text-xs text-white/25 mt-1 mx-2">
                  {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </motion.div>
            );
          })}
        </AnimatePresence>
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="px-4 py-3 border-t border-white/8">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a message..."
            maxLength={500}
            className="flex-1 bg-dark-500 border border-white/10 rounded-xl px-3 py-2.5
                       text-white text-sm placeholder-white/30 focus:outline-none
                       focus:border-brand-500 transition-colors"
          />
          <button
            onClick={sendMessage}
            disabled={!input.trim()}
            className="w-10 h-10 bg-brand-600 hover:bg-brand-500 disabled:opacity-40
                       rounded-xl flex items-center justify-center transition-all
                       disabled:cursor-not-allowed active:scale-95 flex-shrink-0"
          >
            <Send size={16} className="text-white" />
          </button>
        </div>
      </div>
    </motion.div>
  );
}