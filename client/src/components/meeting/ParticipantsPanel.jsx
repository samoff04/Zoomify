import React from 'react';
import { Mic, MicOff, Video, VideoOff, Hand, Crown, UserX, Lock, DoorOpen, Check, X, VolumeX, Scale } from 'lucide-react';
import PanelShell from './PanelShell.jsx';
import UserAvatar from '../ui/UserAvatar.jsx';
import { useMeetingStore } from '../../store/meetingStore.js';

function Toggle({ checked, onChange, label, icon: Icon }) {
  return (
    <button
      onClick={() => onChange(!checked)}
      aria-pressed={checked}
      className={`flex items-center gap-2 px-3.5 py-2 rounded-full text-[13px] border transition-all
                  ${checked ? 'bg-ink-900 text-paper-50 border-ink-900' : 'border-ink-900/15 text-ink-700 hover:bg-ink-900/[0.05]'}`}
    >
      <Icon size={13} /> {label}
    </button>
  );
}

function Row({ name, avatar, hand, audio, video, host, you, talking, socketId, isHost, emit }) {
return (
  <li className="flex items-center gap-3 py-2.5 group">
    <div className={`rounded-full ${talking ? 'ring-2 ring-ember-400 ring-offset-2 ring-offset-paper-100' : ''}`}>
      <UserAvatar name={name} src={avatar} className="w-9 h-9 text-sm" />
    </div>
    <div className="min-w-0 flex-1">
      <p className="text-sm text-ink-900 font-medium truncate flex items-center gap-1.5">
        {name}{you && <span className="text-ink-400 font-normal">(You)</span>}
        {host && <Crown size={12} className="text-ember-500 flex-shrink-0" aria-label="Host" />}
      </p>
    </div>
    {hand && <Hand size={15} className="text-ember-500" aria-label="Hand raised" />}
    {audio ? <Mic size={14} className="text-ink-400" /> : <MicOff size={14} className="text-ember-500" />}
    {video ? <Video size={14} className="text-ink-400" /> : <VideoOff size={14} className="text-ink-300" />}
    {isHost && !you && (
      <span className="flex gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
        {audio && (
          <button onClick={() => emit('host:mute', { targetSocketId: socketId })} title="Ask to mute" aria-label={`Ask ${name} to mute`}
            className="w-7 h-7 rounded-full hover:bg-ink-900/[0.08] text-ink-600 flex items-center justify-center"><VolumeX size={13} /></button>
        )}
        <button onClick={() => emit('host:remove', { targetSocketId: socketId })} title="Remove from meeting" aria-label={`Remove ${name}`}
          className="w-7 h-7 rounded-full hover:bg-ember-500/15 text-ember-500 flex items-center justify-center"><UserX size={13} /></button>
      </span>
    )}
  </li>
);
}

export default function ParticipantsPanel({ socket, roomId, self, onClose }) {
  const peers = useMeetingStore((s) => s.peers);
  const speaking = useMeetingStore((s) => s.speakingPeers);
  const isHost = useMeetingStore((s) => s.isHost);
  const locked = useMeetingStore((s) => s.locked);
  const waitingRoom = useMeetingStore((s) => s.waitingRoom);
  const waitingList = useMeetingStore((s) => s.waitingList);
  const handRaised = useMeetingStore((s) => s.handRaised);
  const airtime = useMeetingStore((s) => s.airtime);

  const list = Object.values(peers);
  const total = airtime.reduce((sum, a) => sum + a.ms, 0);
  const ranked = [...airtime].sort((a, b) => b.ms - a.ms);
  const dominant = ranked[0] && total > 20000 && airtime.length >= 3 && ranked[0].ms / total > 0.6 ? ranked[0] : null;

  const emit = (event, payload = {}) => socket?.emit(event, { roomId, ...payload });

  return (
    <PanelShell eyebrow={`${list.length + 1} in this call`} title="People" onClose={onClose}>
      {isHost && (
        <div className="mb-6">
          <p className="eyebrow mb-3">Host controls</p>
          <div className="flex flex-wrap gap-2">
            <Toggle checked={locked} onChange={(v) => emit('host:lock', { locked: v })} label="Lock meeting" icon={Lock} />
            <Toggle checked={waitingRoom} onChange={(v) => emit('host:waiting-room', { enabled: v })} label="Waiting room" icon={DoorOpen} />
            <button onClick={() => emit('host:mute-all')}
              className="flex items-center gap-2 px-3.5 py-2 rounded-full text-[13px] border border-ink-900/15 text-ink-700 hover:bg-ink-900/[0.05] transition-all">
              <VolumeX size={13} /> Mute all
            </button>
          </div>
        </div>
      )}

      {isHost && waitingList.length > 0 && (
        <div className="mb-6 rounded-2xl bg-ember-500/10 border border-ember-500/25 p-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-[13px] font-medium text-ink-900">Waiting to join ({waitingList.length})</p>
            {waitingList.length > 1 && (
              <button onClick={() => emit('waiting:admit', { all: true })} className="text-xs text-ember-500 font-medium hover:underline">Admit all</button>
            )}
          </div>
          <ul className="space-y-2.5">
            {waitingList.map((w) => (
              <li key={w.socketId} className="flex items-center gap-3">
                <UserAvatar name={w.userName} src={w.avatar} className="w-8 h-8 text-xs" />
                <span className="flex-1 text-sm text-ink-900 truncate">{w.userName}</span>
                <button onClick={() => emit('waiting:admit', { socketId: w.socketId })} aria-label={`Admit ${w.userName}`}
                  className="w-8 h-8 rounded-full bg-ink-900 text-paper-50 flex items-center justify-center"><Check size={14} /></button>
                <button onClick={() => emit('waiting:deny', { socketId: w.socketId })} aria-label={`Decline ${w.userName}`}
                  className="w-8 h-8 rounded-full border border-ink-900/20 text-ink-700 flex items-center justify-center"><X size={14} /></button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <ul className="divide-y divide-ink-900/[0.07]">
        <Row name={self.name} avatar={self.avatar} hand={handRaised} audio={self.audio} video={self.video}
          host={isHost} you talking={self.speaking} isHost={isHost} emit={emit} />
        {list.map((p) => (
          <Row key={p.socketId} socketId={p.socketId} name={p.userName} avatar={p.avatar} hand={p.hand}
            audio={p.audio !== false} video={p.video !== false} host={p.isHost} talking={speaking.has(p.socketId)} isHost={isHost} emit={emit} />
        ))}
      </ul>

      <div className="mt-8">
        <p className="eyebrow mb-1 flex items-center gap-2"><Scale size={12} /> Airtime</p>
        <p className="text-ink-500 text-xs mb-4">Who has been talking, so everyone gets a say.</p>
        {ranked.length === 0 || total < 3000 ? (
          <p className="text-ink-400 text-[13px]">Appears once people start speaking.</p>
        ) : (
          <ul className="space-y-3">
            {ranked.map((a) => {
              const pct = Math.round((a.ms / total) * 100);
              return (
                <li key={a.key}>
                  <div className="flex justify-between text-[13px] mb-1.5">
                    <span className="text-ink-900 truncate pr-3">{a.name}</span>
                    <span className="text-ink-500 font-mono text-xs">{pct}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-ink-900/10 overflow-hidden">
                    <div className="h-full rounded-full bg-ember-500 transition-all duration-700" style={{ width: `${pct}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {dominant && (
          <p className="mt-4 text-xs text-ink-600 bg-ink-900/[0.05] rounded-xl px-3 py-2.5">
            {dominant.name} has spoken {Math.round((dominant.ms / total) * 100)}% of the time. Consider inviting others in.
          </p>
        )}
      </div>
    </PanelShell>
  );
}
