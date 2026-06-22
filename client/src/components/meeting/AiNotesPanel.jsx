import React from 'react';
import { motion } from 'framer-motion';
import { X, Sparkles, Copy, Download } from 'lucide-react';
import toast from 'react-hot-toast';

export default function AiNotesPanel({ notes, generating, onGenerate, onClose, onUpdate }) {
  const copyNotes = () => {
    navigator.clipboard.writeText(notes);
    toast.success('Notes copied to clipboard!');
  };

  const downloadNotes = () => {
    const blob = new Blob([notes], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `meeting-notes-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Notes downloaded!');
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
        <div className="flex items-center gap-2">
          <Sparkles size={16} className="text-brand-400" />
          <h3 className="font-semibold text-white">AI Meeting Notes</h3>
        </div>
        <button onClick={onClose} className="text-white/40 hover:text-white transition-colors">
          <X size={18} />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-4 py-3">
        {!notes && !generating && (
          <div className="flex flex-col items-center justify-center h-full text-center gap-4 py-8">
            <div className="w-16 h-16 bg-brand-600/20 rounded-2xl flex items-center justify-center">
              <Sparkles size={28} className="text-brand-400" />
            </div>
            <div>
              <p className="text-white font-medium mb-1">Generate AI Notes</p>
              <p className="text-white/40 text-sm">
                AI will summarize your meeting with key points, decisions, and action items.
              </p>
            </div>
          </div>
        )}

        {generating && (
          <div className="flex flex-col items-center justify-center h-full gap-4">
            <div className="relative w-16 h-16">
              <div className="w-16 h-16 border-4 border-brand-500/30 rounded-full" />
              <div className="absolute inset-0 w-16 h-16 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
            </div>
            <p className="text-white/60 text-sm">AI is analyzing your meeting...</p>
          </div>
        )}

        {notes && !generating && (
          <pre className="text-white/80 text-xs leading-relaxed whitespace-pre-wrap font-sans">
            {notes}
          </pre>
        )}
      </div>

      {/* Actions */}
      <div className="px-4 py-3 border-t border-white/8 space-y-2">
        {notes && (
          <div className="flex gap-2 mb-2">
            <button onClick={copyNotes}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl
                         bg-dark-500 hover:bg-dark-400 text-white/70 hover:text-white text-sm transition-all">
              <Copy size={14} /> Copy
            </button>
            <button onClick={downloadNotes}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl
                         bg-dark-500 hover:bg-dark-400 text-white/70 hover:text-white text-sm transition-all">
              <Download size={14} /> Download
            </button>
          </div>
        )}
        <button
          onClick={onGenerate}
          disabled={generating}
          className="w-full btn-primary flex items-center justify-center gap-2 py-2.5 text-sm"
        >
          <Sparkles size={15} />
          {generating ? 'Generating...' : notes ? 'Regenerate Notes' : 'Generate Notes'}
        </button>
      </div>
    </motion.div>
  );
}