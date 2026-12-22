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
      className="bg-paper-100 text-ink-900 shadow-dark flex flex-col h-full rounded-[22px] overflow-hidden"
      style={{ width: 340 }}
    >
      <div className="flex items-center justify-between px-5 pt-5 pb-4">
        <div>
          <p className="eyebrow mb-1.5">Summary</p>
          <h3 className="font-display text-[28px] leading-none text-ink-900">Meeting notes</h3>
        </div>
        <button onClick={onClose} aria-label="Close notes" className="w-8 h-8 rounded-full text-ink-500 hover:text-ink-900 hover:bg-ink-900/[0.07] flex items-center justify-center transition-colors">
          <X size={17} />
        </button>
      </div>

      <div className="mx-5 border-t border-ink-900/10" />

      <div className="flex-1 overflow-y-auto px-5 py-5">
        {!notes && !generating && (
          <div className="flex flex-col items-center justify-center h-full text-center gap-4 py-8">
            <div className="w-14 h-14 rounded-full bg-paper-200 flex items-center justify-center">
              <Sparkles size={22} className="text-ember-500" />
            </div>
            <div>
              <p className="font-display text-2xl text-ink-900 mb-1.5">Nothing captured yet</p>
              <p className="text-ink-500 text-[13px] leading-relaxed">
                Turn this call into key points, decisions and action items.
              </p>
            </div>
          </div>
        )}

        {generating && (
          <div className="flex flex-col items-center justify-center h-full gap-4">
            <div className="flex gap-1.5">
              <span className="w-2 h-2 rounded-full bg-ember-500 animate-pulse-soft" />
              <span className="w-2 h-2 rounded-full bg-ember-500 animate-pulse-soft [animation-delay:200ms]" />
              <span className="w-2 h-2 rounded-full bg-ember-500 animate-pulse-soft [animation-delay:400ms]" />
            </div>
            <p className="eyebrow">Writing summary</p>
          </div>
        )}

        {notes && !generating && (
          <pre className="text-ink-700 text-[13px] leading-[1.75] whitespace-pre-wrap font-sans">
            {notes}
          </pre>
        )}
      </div>

      <div className="px-5 py-4 border-t border-ink-900/10 space-y-2.5">
        {notes && (
          <div className="flex gap-2">
            <button onClick={copyNotes}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-full
                         border border-ink-900/15 hover:bg-ink-900/[0.05] text-ink-700 text-[13px] transition-all">
              <Copy size={13} /> Copy
            </button>
            <button onClick={downloadNotes}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-full
                         border border-ink-900/15 hover:bg-ink-900/[0.05] text-ink-700 text-[13px] transition-all">
              <Download size={13} /> Download
            </button>
          </div>
        )}
        <button
          onClick={onGenerate}
          disabled={generating}
          className="w-full btn-primary py-3"
        >
          <Sparkles size={14} />
          {generating ? 'Generating...' : notes ? 'Regenerate Notes' : 'Generate Notes'}
        </button>
      </div>
    </motion.div>
  );
}
