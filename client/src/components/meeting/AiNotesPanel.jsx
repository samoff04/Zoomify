import React, { useState } from 'react';
import { Sparkles, Copy, Download, Plus, FileText, CheckSquare } from 'lucide-react';
import toast from 'react-hot-toast';
import PanelShell from './PanelShell.jsx';
import { useMeetingStore } from '../../store/meetingStore.js';

const save = (text, name) => {
  const blob = new Blob([text], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
};

export default function AiNotesPanel({ notes, generating, onGenerate, onClose, actionItems, onAddAction, signedIn }) {
  const transcript = useMeetingStore((s) => s.transcript);
  const [draft, setDraft] = useState('');

  const copyNotes = () => {
    navigator.clipboard.writeText(notes).then(
      () => toast.success('Notes copied'),
      () => toast.error('Could not copy')
    );
  };

  const downloadNotes = () => {
    save(notes, `meeting-notes-${Date.now()}.txt`);
    toast.success('Notes downloaded');
  };

  const downloadTranscript = () => {
    const body = transcript
      .map((t) => `[${new Date(t.at).toLocaleTimeString()}] ${t.speaker}: ${t.text}`)
      .join('\n');
    save(body, `transcript-${Date.now()}.txt`);
    toast.success('Transcript downloaded');
  };

  const addAction = (e) => {
    e.preventDefault();
    if (!draft.trim()) return;
    onAddAction(draft);
    setDraft('');
  };

  return (
    <PanelShell
      eyebrow="Summary"
      title="Meeting notes"
      onClose={onClose}
      footer={
        <div className="space-y-2.5">
          {(notes || transcript.length > 0) && (
            <div className="flex gap-2">
              {notes && (
                <>
                  <button onClick={copyNotes} className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-full border border-ink-900/15 hover:bg-ink-900/[0.05] text-ink-700 text-[13px] transition-all">
                    <Copy size={13} /> Copy
                  </button>
                  <button onClick={downloadNotes} className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-full border border-ink-900/15 hover:bg-ink-900/[0.05] text-ink-700 text-[13px] transition-all">
                    <Download size={13} /> Notes
                  </button>
                </>
              )}
              {transcript.length > 0 && (
                <button onClick={downloadTranscript} className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-full border border-ink-900/15 hover:bg-ink-900/[0.05] text-ink-700 text-[13px] transition-all">
                  <FileText size={13} /> Transcript
                </button>
              )}
            </div>
          )}
          <button onClick={onGenerate} disabled={generating} className="w-full btn-primary py-3">
            <Sparkles size={14} />
            {generating ? 'Generating...' : notes ? 'Regenerate Notes' : 'Generate Notes'}
          </button>
        </div>
      }
    >
      {!notes && !generating && (
        <div className="flex flex-col items-center justify-center text-center gap-4 py-8">
          <div className="w-14 h-14 rounded-full bg-paper-200 flex items-center justify-center">
            <Sparkles size={22} className="text-ember-500" />
          </div>
          <div>
            <p className="font-display text-2xl text-ink-900 mb-1.5">Nothing captured yet</p>
            <p className="text-ink-500 text-[13px] leading-relaxed">
              Turn this call into decisions, action items and airtime from your chat and captions.
            </p>
          </div>
        </div>
      )}

      {generating && (
        <div className="flex flex-col items-center justify-center gap-4 py-16">
          <div className="flex gap-1.5">
            <span className="w-2 h-2 rounded-full bg-ember-500 animate-pulse-soft" />
            <span className="w-2 h-2 rounded-full bg-ember-500 animate-pulse-soft [animation-delay:200ms]" />
            <span className="w-2 h-2 rounded-full bg-ember-500 animate-pulse-soft [animation-delay:400ms]" />
          </div>
          <p className="eyebrow">Writing summary</p>
        </div>
      )}

      {notes && !generating && (
        <pre className="text-ink-700 text-[13px] leading-[1.75] whitespace-pre-wrap font-sans">{notes}</pre>
      )}

      {!generating && (
        <div className="mt-7 pt-6 border-t border-ink-900/10">
          <p className="eyebrow mb-1 flex items-center gap-2"><CheckSquare size={12} /> Follow-ups</p>
          <p className="text-ink-500 text-xs mb-4">
            {signedIn ? 'Saved to your dashboard so nothing gets lost.' : 'Sign in to keep follow-ups on your dashboard.'}
          </p>
          {actionItems.length > 0 && (
            <ul className="space-y-2 mb-4">
              {actionItems.map((item) => (
                <li key={item} className="flex gap-2.5 text-[13px] text-ink-800">
                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-ember-500 flex-shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
          )}
          <form onSubmit={addAction} className="flex gap-2">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={240}
              placeholder="Add a follow-up"
              aria-label="Add a follow-up"
              className="input-field !py-2.5 !text-[13px]"
            />
            <button type="submit" aria-label="Add follow-up" className="w-11 rounded-xl bg-ink-900 text-paper-50 flex items-center justify-center flex-shrink-0">
              <Plus size={15} />
            </button>
          </form>
        </div>
      )}
    </PanelShell>
  );
}
