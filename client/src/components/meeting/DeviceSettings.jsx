import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Mic, Video, Volume2 } from 'lucide-react';

const supportsSink = typeof HTMLMediaElement !== 'undefined' && 'setSinkId' in HTMLMediaElement.prototype;

function Select({ icon: Icon, label, value, options, onChange }) {
  return (
    <label className="block">
      <span className="flex items-center gap-2 text-[12px] font-medium text-ink-600 mb-1.5"><Icon size={13} /> {label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="input-field !py-2.5 !text-[13px]"
      >
        {options.length === 0 && <option value="">None found</option>}
        {options.map((d, i) => (
          <option key={d.deviceId || i} value={d.deviceId}>{d.label || `${label} ${i + 1}`}</option>
        ))}
      </select>
    </label>
  );
}

export default function DeviceSettings({ localStream, sinkId, onSwitch, onSinkChange }) {
  const [devices, setDevices] = useState({ audioinput: [], videoinput: [], audiooutput: [] });

  useEffect(() => {
    let alive = true;
    navigator.mediaDevices?.enumerateDevices?.().then((list) => {
      if (!alive) return;
      setDevices({
        audioinput: list.filter((d) => d.kind === 'audioinput' && d.deviceId),
        videoinput: list.filter((d) => d.kind === 'videoinput' && d.deviceId),
        audiooutput: list.filter((d) => d.kind === 'audiooutput' && d.deviceId),
      });
    });
    return () => { alive = false; };
  }, [localStream]);

  const micId = localStream?.getAudioTracks()[0]?.getSettings().deviceId || '';
  const camId = localStream?.getVideoTracks()[0]?.getSettings().deviceId || '';

  return (
    <motion.div
      initial={{ opacity: 0, y: 8, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 8, scale: 0.97 }}
      transition={{ duration: 0.15 }}
      className="absolute right-0 top-[calc(100%+10px)] w-72 bg-paper-100 text-ink-900 rounded-2xl shadow-dark p-4 space-y-4 z-50"
      role="dialog"
      aria-label="Audio and video settings"
    >
      <Select icon={Mic} label="Microphone" value={micId} options={devices.audioinput} onChange={(id) => onSwitch('audio', id)} />
      <Select icon={Video} label="Camera" value={camId} options={devices.videoinput} onChange={(id) => onSwitch('video', id)} />
      {supportsSink && (
        <Select icon={Volume2} label="Speaker" value={sinkId} options={devices.audiooutput} onChange={onSinkChange} />
      )}
    </motion.div>
  );
}
