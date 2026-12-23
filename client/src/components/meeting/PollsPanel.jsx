import React, { useState } from 'react';
import { Plus, Minus, BarChart3, Lock } from 'lucide-react';
import PanelShell from './PanelShell.jsx';
import { useMeetingStore } from '../../store/meetingStore.js';

export default function PollsPanel({ socket, roomId, onClose }) {
  const polls = useMeetingStore((s) => s.polls);
  const voted = useMeetingStore((s) => s.votedPolls);
  const markVoted = useMeetingStore((s) => s.markVoted);
  const isHost = useMeetingStore((s) => s.isHost);
  const [creating, setCreating] = useState(false);
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '']);

  const canCreate = question.trim() && options.filter((o) => o.trim()).length >= 2;

  const create = () => {
    if (!canCreate) return;
    socket.emit('poll:create', { roomId, question: question.trim(), options: options.map((o) => o.trim()).filter(Boolean) });
    setQuestion('');
    setOptions(['', '']);
    setCreating(false);
  };

  const vote = (poll, index) => {
    socket.emit('poll:vote', { roomId, pollId: poll.id, optionIndex: index });
    markVoted(poll.id, index);
  };

  return (
    <PanelShell eyebrow="Quick questions" title="Polls" onClose={onClose}>
      {polls.length === 0 && !creating && (
        <div className="text-center py-10">
          <div className="w-14 h-14 rounded-full bg-paper-200 flex items-center justify-center mx-auto mb-4">
            <BarChart3 size={22} className="text-ember-500" />
          </div>
          <p className="font-display text-2xl text-ink-900 mb-1.5">No polls yet</p>
          <p className="text-ink-500 text-[13px]">{isHost ? 'Ask the room a question and see answers live.' : 'The host can start a poll.'}</p>
        </div>
      )}

      <div className="space-y-4">
        {polls.map((poll) => {
          const hasVoted = voted[poll.id] !== undefined;
          const showResults = hasVoted || !poll.open || isHost;
          return (
            <div key={poll.id} className="rounded-2xl border border-ink-900/10 bg-paper-50 p-4">
              <div className="flex items-start justify-between gap-3 mb-3">
                <p className="text-sm font-medium text-ink-900">{poll.question}</p>
                {!poll.open && <span className="flex items-center gap-1 text-[11px] text-ink-400 flex-shrink-0"><Lock size={10} /> Closed</span>}
              </div>
              <ul className="space-y-2">
                {poll.options.map((o, i) => {
                  const pct = poll.total ? Math.round((o.votes / poll.total) * 100) : 0;
                  return (
                    <li key={i}>
                      <button
                        disabled={hasVoted || !poll.open}
                        onClick={() => vote(poll, i)}
                        className={`relative w-full text-left rounded-xl border px-3.5 py-2.5 text-[13px] overflow-hidden transition-all
                                    ${voted[poll.id] === i ? 'border-ember-500' : 'border-ink-900/15'}
                                    ${!hasVoted && poll.open ? 'hover:border-ink-900/40' : 'cursor-default'}`}
                      >
                        {showResults && (
                          <span className="absolute inset-y-0 left-0 bg-ember-500/15 transition-all duration-500" style={{ width: `${pct}%` }} />
                        )}
                        <span className="relative flex justify-between gap-3 text-ink-900">
                          <span>{o.text}</span>
                          {showResults && <span className="font-mono text-xs text-ink-500">{pct}%</span>}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              <div className="flex items-center justify-between mt-3 text-xs text-ink-400">
                <span>{poll.total} {poll.total === 1 ? 'vote' : 'votes'}</span>
                {isHost && poll.open && (
                  <button onClick={() => socket.emit('poll:close', { roomId, pollId: poll.id })} className="text-ink-700 hover:text-ink-900 underline underline-offset-4">
                    Close poll
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {isHost && (
        <div className="mt-5">
          {!creating ? (
            <button onClick={() => setCreating(true)} className="btn-primary w-full py-3"><Plus size={14} /> New poll</button>
          ) : (
            <div className="space-y-3">
              <input className="input-field" placeholder="Your question" maxLength={200} value={question} onChange={(e) => setQuestion(e.target.value)} />
              {options.map((o, i) => (
                <div key={i} className="flex gap-2">
                  <input className="input-field" placeholder={`Option ${i + 1}`} maxLength={80} value={o}
                    onChange={(e) => setOptions(options.map((x, j) => (j === i ? e.target.value : x)))} />
                  {options.length > 2 && (
                    <button onClick={() => setOptions(options.filter((_, j) => j !== i))} aria-label="Remove option"
                      className="w-11 rounded-xl border border-ink-900/15 text-ink-500 hover:text-ink-900 flex items-center justify-center flex-shrink-0"><Minus size={14} /></button>
                  )}
                </div>
              ))}
              {options.length < 6 && (
                <button onClick={() => setOptions([...options, ''])} className="text-[13px] text-ink-600 hover:text-ink-900 flex items-center gap-1.5">
                  <Plus size={13} /> Add option
                </button>
              )}
              <div className="flex gap-2.5 pt-1">
                <button onClick={() => setCreating(false)} className="btn-ghost flex-1 py-2.5">Cancel</button>
                <button onClick={create} disabled={!canCreate} className="btn-accent flex-1 py-2.5">Start poll</button>
              </div>
            </div>
          )}
        </div>
      )}
    </PanelShell>
  );
}
