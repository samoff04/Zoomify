import { useState, useCallback, useRef, useEffect } from 'react';
import { useMeetingStore } from '../store/meetingStore.js';
import { saveNotesAPI } from '../api/meeting.api.js';
import toast from 'react-hot-toast';

const ACTION_RE = /\b(todo|to-do|action item|follow[- ]?up|need to|needs to|must|please|deadline|assign|owner|send|share|schedule|review|by (?:eod|tomorrow|monday|tuesday|wednesday|thursday|friday|next week))\b/i;
const DECISION_RE = /\b(decid|agreed?|approved?|final(?:ised|ized)?|confirmed?|let'?s go with|go with|sounds good)\b/i;

const clip = (text, max = 140) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

const buildNotes = ({ title, names, minutes, messages, reactionTotals }) => {
  const lines = [];
  lines.push(`📋 ${title || 'Meeting'} — Notes`);
  lines.push('');
  lines.push(`Date: ${new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}`);
  lines.push(`Duration: ${minutes} min`);
  lines.push(`Participants (${names.length}): ${names.join(', ')}`);

  const actions = messages.filter((m) => ACTION_RE.test(m.message));
  const decisions = messages.filter((m) => DECISION_RE.test(m.message) && !ACTION_RE.test(m.message));
  const used = new Set([...actions, ...decisions]);
  const highlights = messages
    .filter((m) => !used.has(m) && m.message.length > 25)
    .sort((a, b) => b.message.length - a.message.length)
    .slice(0, 4);

  if (decisions.length) {
    lines.push('', 'Decisions');
    decisions.slice(0, 6).forEach((m) => lines.push(`• ${clip(m.message)} (${m.sender})`));
  }

  if (actions.length) {
    lines.push('', 'Action items');
    actions.slice(0, 8).forEach((m) => lines.push(`• ${clip(m.message)} (${m.sender})`));
  }

  if (highlights.length) {
    lines.push('', 'Chat highlights');
    highlights.forEach((m) => lines.push(`• ${clip(m.message)} (${m.sender})`));
  }

  if (!messages.length) {
    lines.push('', 'No chat activity was captured. Messages sent in chat are summarised here as decisions, action items and highlights.');
  }

  const reactions = Object.entries(reactionTotals);
  if (reactions.length) {
    lines.push('', `Reactions: ${reactions.map(([emoji, count]) => `${emoji} ×${count}`).join('  ')}`);
  }

  lines.push('', `Messages exchanged: ${messages.length}`);
  return lines.join('\n');
};

export const useAiNotes = (socket, roomId, participants, meta = {}) => {
  const [generating, setGenerating] = useState(false);
  const [showNotes, setShowNotes]   = useState(false);
  const { aiNotes, setAiNotes }     = useMeetingStore();
  const [startTime] = useState(() => Date.now());
  const metaRef = useRef(meta);
  const participantsRef = useRef(participants);

  useEffect(() => {
    metaRef.current = meta;
    participantsRef.current = participants;
  });

  const generateNotes = useCallback(async () => {
    setGenerating(true);
    toast.loading('Writing meeting notes...', { id: 'ai-notes' });

    await new Promise((r) => setTimeout(r, 900));

    const { messages, reactionTotals } = useMeetingStore.getState();
    const { title, selfName } = metaRef.current;
    const names = Array.from(
      new Set([selfName, ...participantsRef.current.map((p) => p.userName)].filter(Boolean))
    );
    const minutes = Math.max(1, Math.round((Date.now() - startTime) / 60000));

    const notes = buildNotes({ title, names, minutes, messages, reactionTotals });

    setAiNotes(notes);
    socket?.emit('notes:update', { roomId, notes });
    saveNotesAPI(roomId, notes).catch(() => {});
    setGenerating(false);
    setShowNotes(true);
    toast.success('Notes ready', { id: 'ai-notes' });
  }, [socket, roomId, setAiNotes, startTime]);

  return { aiNotes, setAiNotes, generating, showNotes, setShowNotes, generateNotes };
};
