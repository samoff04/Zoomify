import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Mic, Video, Volume2, Sparkles, Gauge } from 'lucide-react';
import { BACKGROUNDS, QUALITY_LEVELS } from '../../utils/backgroundProcessor.js';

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

export default function DeviceSettings({ localStream, sinkId, onSwitch, onSinkChange, background, onBackground, quality, onQuality }) {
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
      className="absolute right-0 top-[calc(100%+10px)] w-80 max-h-[75vh] overflow-y-auto bg-paper-100 text-ink-900 rounded-2xl shadow-dark p-4 space-y-4 z-50"
      role="dialog"
      aria-label="Audio and video settings"
    >
      <Select icon={Mic} label="Microphone" value={micId} options={devices.audioinput} onChange={(id) => onSwitch('audio', id)} />
      <Select icon={Video} label="Camera" value={camId} options={devices.videoinput} onChange={(id) => onSwitch('video', id)} />
      {supportsSink && (
        <Select icon={Volume2} label="Speaker" value={sinkId} options={devices.audiooutput} onChange={onSinkChange} />
      )}

      <div>
        <span className="flex items-center gap-2 text-[12px] font-medium text-ink-600 mb-2"><Sparkles size={13} /> Background</span>
        <div className="grid grid-cols-5 gap-2">
          {BACKGROUNDS.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => onBackground(b)}
              aria-pressed={background === b.id}
              aria-label={`Background ${b.label}`}
              title={b.label}
              className={`relative aspect-square rounded-xl overflow-hidden border text-[10px] font-medium transition-all ${
                background === b.id ? 'border-ember-500 ring-2 ring-ember-500/30' : 'border-ink-900/15 hover:border-ink-900/40'
              }`}
            >
              {b.image ? (
                <img src={b.image} alt="" className="absolute inset-0 w-full h-full object-cover" />
              ) : (
                <span className={`absolute inset-0 flex items-center justify-center ${b.id === 'blur' ? 'bg-ink-900/10 backdrop-blur-sm' : 'bg-paper-200'} text-ink-700`}>
                  {b.label}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div>
        <span className="flex items-center gap-2 text-[12px] font-medium text-ink-600 mb-2"><Gauge size={13} /> Video quality</span>
        <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-paper-200">
          {QUALITY_LEVELS.map((q) => (
            <button
              key={q.id}
              type="button"
              onClick={() => onQuality(q.id)}
              aria-pressed={quality === q.id}
              className={`py-1.5 rounded-lg text-[12px] font-medium transition-colors ${
                quality === q.id ? 'bg-paper-50 text-ink-900 shadow-soft' : 'text-ink-500 hover:text-ink-900'
              }`}
            >
              {q.label}
            </button>
          ))}
        </div>
        <p className="text-[11px] text-ink-500 mt-2">
          {quality === 'auto' ? 'Adjusts to your connection and the size of the call.' : 'Fixed quality. Higher settings use more bandwidth.'}
        </p>
      </div>
    </motion.div>
  );
}
