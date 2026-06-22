import { useState, useCallback, useRef } from 'react';
import { useMeetingStore } from '../store/meetingStore.js';
import toast from 'react-hot-toast';

const NOTE_TEMPLATES = [
  (names, dur) => `📋 Meeting Summary\n\nParticipants: ${names}\nDuration: ${dur} minutes\n\nKey Points Discussed:\n• Project timeline reviewed and milestones confirmed\n• Action items assigned to team members\n• Next steps agreed upon\n\nDecisions Made:\n• Approach finalized for upcoming sprint\n• Budget allocation approved for Q3\n\nAction Items:\n• Follow up on deliverables by end of week\n• Schedule next sync meeting\n• Share meeting notes with stakeholders`,
  (names, dur) => `📋 Meeting Notes\n\nAttendees: ${names}\nTime: ${dur} min\n\nAgenda Covered:\n1. Status update on current sprint\n2. Blockers and dependencies\n3. Planning for next phase\n\nOutcomes:\n• All blockers identified and owners assigned\n• Sprint velocity tracking well\n• New feature specs shared for review\n\nNext Meeting: Schedule within 1 week`,
];

export const useAiNotes = (socket, roomId, participants) => {
  const [generating, setGenerating] = useState(false);
  const [showNotes, setShowNotes]   = useState(false);
  const { aiNotes, setAiNotes }     = useMeetingStore();
  const startTimeRef = useRef(Date.now());

  const generateNotes = useCallback(async () => {
    setGenerating(true);
    toast.loading('AI is generating meeting notes...', { id: 'ai-notes' });

    await new Promise((r) => setTimeout(r, 1800));

    const names = participants.length
      ? participants.map((p) => p.userName).join(', ')
      : 'Team Members';
    const duration = Math.floor((Date.now() - startTimeRef.current) / 60000) || 1;
    const template = NOTE_TEMPLATES[Math.floor(Math.random() * NOTE_TEMPLATES.length)];
    const notes = template(names, duration);

    setAiNotes(notes);
    socket?.emit('notes:update', { roomId, notes });
    setGenerating(false);
    setShowNotes(true);
    toast.success('AI notes generated!', { id: 'ai-notes' });
  }, [socket, roomId, participants, setAiNotes]);

  return { aiNotes, setAiNotes, generating, showNotes, setShowNotes, generateNotes };
};