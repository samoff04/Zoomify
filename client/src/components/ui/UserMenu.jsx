import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { LogOut, Settings, LayoutGrid } from 'lucide-react';
import UserAvatar from './UserAvatar.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

export default function UserMenu() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const item = 'flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm text-ink-700 hover:bg-ink-900/[0.06] hover:text-ink-900 transition-colors text-left';

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((p) => !p)}
        aria-label="Account menu"
        aria-expanded={open}
        className="rounded-full ring-offset-2 ring-offset-paper-100 hover:ring-2 hover:ring-ink-900/20 transition-all"
      >
        <UserAvatar name={user?.name} src={user?.avatar} className="w-10 h-10 text-lg" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.14 }}
            className="absolute right-0 top-[calc(100%+10px)] w-64 bg-paper-50 border border-ink-900/10 rounded-2xl shadow-lift p-2 z-50"
          >
            <div className="flex items-center gap-3 px-3 py-3 mb-1">
              <UserAvatar name={user?.name} src={user?.avatar} className="w-11 h-11 text-xl" />
              <div className="min-w-0">
                <p className="text-ink-900 text-sm font-medium truncate">{user?.name}</p>
                <p className="text-ink-400 text-xs truncate">{user?.jobTitle || user?.email}</p>
              </div>
            </div>
            <div className="h-px bg-ink-900/10 mx-2 mb-1" />
            <Link to="/dashboard" onClick={() => setOpen(false)} className={item}><LayoutGrid size={15} /> Dashboard</Link>
            <Link to="/settings" onClick={() => setOpen(false)} className={item}><Settings size={15} /> Profile and settings</Link>
            <button onClick={() => { setOpen(false); logout(); }} className={item}><LogOut size={15} /> Sign out</button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
