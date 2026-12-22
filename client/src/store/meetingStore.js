import { create } from 'zustand';

export const useMeetingStore = create((set) => ({
  peers: {},
  addPeer: (socketId, data) =>
    set((s) => ({ peers: { ...s.peers, [socketId]: data } })),
  removePeer: (socketId) =>
    set((s) => {
      const peers = { ...s.peers };
      delete peers[socketId];
      return { peers };
    }),
  updatePeer: (socketId, updates) =>
    set((s) =>
      s.peers[socketId]
        ? { peers: { ...s.peers, [socketId]: { ...s.peers[socketId], ...updates } } }
        : s
    ),
  clearPeers: () => set({ peers: {} }),

  audioEnabled: true,
  videoEnabled: true,
  screenSharing: false,
  focusMode: false,
  toggleAudio: () => set((s) => ({ audioEnabled: !s.audioEnabled })),
  toggleVideo: () => set((s) => ({ videoEnabled: !s.videoEnabled })),
  toggleScreenShare: () => set((s) => ({ screenSharing: !s.screenSharing })),
  toggleFocusMode: () => set((s) => ({ focusMode: !s.focusMode })),

  messages: [],
  addMessage: (msg) => set((s) => ({ messages: [...s.messages, msg] })),
  clearMessages: () => set({ messages: [] }),

  reactions: [],
  reactionTotals: {},
  addReaction: (reaction) => {
    set((s) => ({
      reactions: [...s.reactions, reaction],
      reactionTotals: {
        ...s.reactionTotals,
        [reaction.emoji]: (s.reactionTotals[reaction.emoji] || 0) + 1,
      },
    }));
    setTimeout(() => {
      set((s) => ({ reactions: s.reactions.filter((r) => r.id !== reaction.id) }));
    }, 3000);
  },

  aiNotes: '',
  setAiNotes: (notes) => set({ aiNotes: notes }),

  speakingPeers: new Set(),
  setSpeaking: (socketId, speaking) =>
    set((s) => {
      const sp = new Set(s.speakingPeers);
      speaking ? sp.add(socketId) : sp.delete(socketId);
      return { speakingPeers: sp };
    }),

  meetingInfo: null,
  setMeetingInfo: (info) => set({ meetingInfo: info }),

  reset: () => set({
    peers: {}, messages: [], reactions: [], reactionTotals: {}, aiNotes: '',
    audioEnabled: true, videoEnabled: true, screenSharing: false,
    focusMode: false, speakingPeers: new Set(), meetingInfo: null,
  }),
}));