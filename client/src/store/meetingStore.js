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
  clearPeers: () => set({ peers: {}, network: 'good' }),
  network: 'good',
  setNetwork: (network) => set({ network }),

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
  activeSpeaker: null,
  setActiveSpeaker: (id) => set({ activeSpeaker: id }),
  setSpeaking: (socketId, speaking) =>
    set((s) => {
      const sp = new Set(s.speakingPeers);
      if (speaking) sp.add(socketId);
      else sp.delete(socketId);
      return { speakingPeers: sp, activeSpeaker: speaking ? socketId : s.activeSpeaker };
    }),

  meetingInfo: null,
  setMeetingInfo: (info) => set({ meetingInfo: info }),

  isHost: false,
  locked: false,
  waitingRoom: false,
  setRoomState: (state) => set((s) => ({
    isHost: state.isHost ?? s.isHost,
    locked: state.locked ?? s.locked,
    waitingRoom: state.waitingRoom ?? s.waitingRoom,
    polls: state.polls ?? s.polls,
  })),

  waitingList: [],
  setWaitingList: (list) => set({ waitingList: list }),

  handRaised: false,
  setHandRaised: (raised) => set({ handRaised: raised }),

  polls: [],
  votedPolls: {},
  upsertPoll: (poll) => set((s) => {
    const exists = s.polls.some((p) => p.id === poll.id);
    return { polls: exists ? s.polls.map((p) => (p.id === poll.id ? poll : p)) : [...s.polls, poll] };
  }),
  markVoted: (pollId, index) => set((s) => ({ votedPolls: { ...s.votedPolls, [pollId]: index } })),

  airtime: [],
  setAirtime: (airtime) => set({ airtime }),

  captionLines: {},
  transcript: [],
  addCaption: (line) => set((s) => ({
    captionLines: { ...s.captionLines, [line.socketId]: { ...line, at: Date.now() } },
    transcript: line.final
      ? [...s.transcript.slice(-2999), { speaker: line.userName, text: line.text, at: new Date().toISOString() }]
      : s.transcript,
  })),
  pruneCaptions: () => set((s) => {
    const cutoff = Date.now() - 6000;
    const next = {};
    Object.entries(s.captionLines).forEach(([k, v]) => { if (v.at > cutoff) next[k] = v; });
    return Object.keys(next).length === Object.keys(s.captionLines).length ? s : { captionLines: next };
  }),

  layout: 'grid',
  setLayout: (layout) => set({ layout }),
  pinnedId: null,
  setPinned: (id) => set((s) => ({ pinnedId: s.pinnedId === id ? null : id })),

  reset: () => set({
    peers: {}, network: 'good', messages: [], reactions: [], reactionTotals: {}, aiNotes: '',
    audioEnabled: true, videoEnabled: true, screenSharing: false,
    focusMode: false, speakingPeers: new Set(), activeSpeaker: null, meetingInfo: null,
    isHost: false, locked: false, waitingRoom: false, waitingList: [],
    handRaised: false, polls: [], votedPolls: {}, airtime: [],
    captionLines: {}, transcript: [], layout: 'grid', pinnedId: null,
  }),
}));