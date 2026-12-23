import { useState, useCallback, useRef, useEffect } from 'react';
import { useMeetingStore } from '../store/meetingStore.js';
import { saveNotesAPI, saveActionItemsAPI } from '../api/meeting.api.js';
import toast from 'react-hot-toast';

const ACTION_RE = /\b(todo|to-do|action item|follow[- ]?up|need to|needs to|must|please|deadline|assign|owner|send|share|schedule|review|i will|i'll|we will|we'll|by (?:eod|tomorrow|monday|tuesday|wednesday|thursday|friday|next week))\b/i;
const DECISION_RE = /\b(decid|agreed?|approved?|final(?:ised|ized)?|confirmed?|let'?s go with|go with|sounds good)\b/i;

const clip = (text, max = 140) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);
const formatMs = (ms) => {
  const s = Math.round(ms / 1000);
  return s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s}s`;
};

const buildNotes = ({ title, names, minutes, lines, reactionTotals, airtime, polls }) => {
  const out = [];
  out.push(`${title || 'Meeting'} — Notes`);
  out.push('');
  out.push(`Date: ${new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}`);
  out.push(`Duration: ${minutes} min`);
  out.push(`Participants (${names.length}): ${names.join(', ')}`);

  const actions = lines.filter((m) => ACTION_RE.test(m.text));
  const decisions = lines.filter((m) => DECISION_RE.test(m.text) && !ACTION_RE.test(m.text));
  const used = new Set([...actions, ...decisions]);
  const highlights = lines
    .filter((m) => !used.has(m) && m.text.length > 25)
    .sort((a, b) => b.text.length - a.text.length)
    .slice(0, 4);

  if (decisions.length) {
    out.push('', 'Decisions');
    decisions.slice(0, 6).forEach((m) => out.push(`• ${clip(m.text)} (${m.speaker})`));
  }
  if (actions.length) {
    out.push('', 'Action items');
    actions.slice(0, 8).forEach((m) => out.push(`• ${clip(m.text)} (${m.speaker})`));
  }
  if (highlights.length) {
    out.push('', 'Highlights');
    highlights.forEach((m) => out.push(`• ${clip(m.text)} (${m.speaker})`));
  }
  if (!lines.length) {
    out.push('', 'No chat or captions were captured. Messages and captions are summarised here as decisions, action items and highlights.');
  }

  const closedPolls = polls.filter((p) => p.total > 0);
  if (closedPolls.length) {
    out.push('', 'Polls');
    closedPolls.forEach((p) => {
      const top = [...p.options].sort((a, b) => b.votes - a.votes)[0];
      out.push(`• ${p.question} → ${top.text} (${top.votes}/${p.total} votes)`);
    });
  }

  const total = airtime.reduce((sum, a) => sum + a.ms, 0);
  if (total > 5000) {
    out.push('', 'Airtime');
    [...airtime].sort((a, b) => b.ms - a.ms).forEach((a) => {
      out.push(`• ${a.name}: ${formatMs(a.ms)} (${Math.round((a.ms / total) * 100)}%)`);
    });
  }

  const reactions = Object.entries(reactionTotals);
  if (reactions.length) {
    out.push('', `Reactions: ${reactions.map(([emoji, count]) => `${emoji} ×${count}`).join('  ')}`);
  }

  return {
    text: out.join('\n'),
    actionItems: actions.slice(0, 8).map((m) => clip(m.text, 200)),
  };
};

export const useAiNotes = (socket, roomId, participants, meta = {}) => {
  const [generating, setGenerating] = useState(false);
  const [actionItems, setActionItems] = useState([]);
  const { aiNotes, setAiNotes } = useMeetingStore();
  const [startTime] = useState(() => Date.now());
  const metaRef = useRef(meta);
  const participantsRef = useRef(participants);

  useEffect(() => {
    metaRef.current = meta;
    participantsRef.current = participants;
  });

  const persistActions = useCallback(async (items) => {
    if (!metaRef.current.signedIn || !items.length) return false;
    try {
      await saveActionItemsAPI(roomId, items);
      return true;
    } catch {
      return false;
    }
  }, [roomId]);

  const generateNotes = useCallback(async () => {
    setGenerating(true);
    toast.loading('Writing meeting notes...', { id: 'ai-notes' });
    await new Promise((r) => setTimeout(r, 700));

    const { messages, transcript, reactionTotals, airtime, polls } = useMeetingStore.getState();
    const { title, selfName } = metaRef.current;
    const names = Array.from(
      new Set([selfName, ...participantsRef.current.map((p) => p.userName)].filter(Boolean))
    );
    const minutes = Math.max(1, Math.round((Date.now() - startTime) / 60000));
    const lines = [
      ...messages.map((m) => ({ speaker: m.sender, text: m.message })),
      ...transcript.map((t) => ({ speaker: t.speaker, text: t.text })),
    ];

    const { text, actionItems: items } = buildNotes({ title, names, minutes, lines, reactionTotals, airtime, polls });

    setAiNotes(text);
    setActionItems((prev) => Array.from(new Set([...prev, ...items])));
    socket?.emit('notes:update', { roomId, notes: text });
    saveNotesAPI(roomId, text).catch(() => {});
    const saved = await persistActions(items);
    setGenerating(false);
    toast.success(saved ? 'Notes ready. Action items saved to your follow-ups' : 'Notes ready', { id: 'ai-notes' });
  }, [socket, roomId, setAiNotes, startTime, persistActions]);

  const addActionItem = useCallback(async (text) => {
    const clean = text.trim().slice(0, 240);
    if (!clean) return;
    setActionItems((prev) => (prev.includes(clean) ? prev : [...prev, clean]));
    await persistActions([clean]);
  }, [persistActions]);

  return { aiNotes, setAiNotes, generating, generateNotes, actionItems, addActionItem };
};
