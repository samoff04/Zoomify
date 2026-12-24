import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, SearchX, Mic, MicOff, Video, VideoOff, CameraOff } from 'lucide-react';
import { getMeetingAPI } from '../api/meeting.api.js';
import { useAuth } from '../context/AuthContext.jsx';
import Logo, { LogoMark } from '../components/ui/Logo.jsx';
import ThemeToggle from '../components/ui/ThemeToggle.jsx';
import UserAvatar from '../components/ui/UserAvatar.jsx';
import { useDevicePreview } from '../hooks/useDevicePreview.js';
import toast from 'react-hot-toast';

function Lobby({ meeting, roomId }) {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const prefs = user?.preferences || {};
  const [guestName, setGuestName] = useState('');
  const videoRef = useRef(null);

  const preview = useDevicePreview({ initialAudio: !prefs.joinMuted, initialVideo: !prefs.joinCameraOff });
  const { stream } = preview;

  useEffect(() => {
    if (videoRef.current) videoRef.current.srcObject = stream;
  }, [stream]);

  const scheduled = meeting.scheduledFor && meeting.status === 'waiting' ? new Date(meeting.scheduledFor) : null;

  const handleJoin = () => {
    const name = (guestName.trim() || user?.name || '').slice(0, 50);
    if (!name) return toast.error('Enter your name to join');
    const devices = {
      audioDeviceId: preview.audioDeviceId,
      videoDeviceId: preview.videoDeviceId,
      audio: preview.audioOn && preview.hasAudio,
      video: preview.videoOn && preview.hasVideo,
    };
    preview.release();
    navigate(`/meeting/${roomId}`, { state: { guestName: name, devices } });
  };

  const showVideo = preview.hasVideo && preview.videoOn;
  const notice = {
    blocked: 'Camera and microphone are blocked. You can still join and listen.',
    unsupported: 'This browser cannot access a camera here. Camera needs HTTPS or localhost.',
    'audio-only': 'No camera found. You will join with audio only.',
  }[preview.status];

  const select = 'input-field !py-2 !text-[13px]';

  return (
    <div className="relative min-h-screen bg-paper-100 flex items-center justify-center px-4 py-10 overflow-hidden">
      <div className="absolute inset-0 dot-grid opacity-60 [mask-image:radial-gradient(60%_60%_at_50%_50%,#000,transparent)]" />
      <div className="fixed top-5 right-5 z-20"><ThemeToggle /></div>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="relative w-full max-w-[920px]">
        <div className="flex justify-center mb-8"><Logo size="md" /></div>

        <div className="grid md:grid-cols-[1.25fr_1fr] bg-paper-50 border border-ink-900/10 rounded-2xl overflow-hidden shadow-lift">
          <div data-theme="light" className="relative min-h-[340px] bg-ink-900 grain-dark">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`absolute inset-0 w-full h-full object-cover -scale-x-100 ${showVideo ? '' : 'hidden'}`}
            />
            {!showVideo && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-gradient-to-b from-ink-700 to-ink-900">
                <div className="absolute inset-0 dot-grid-dark opacity-60" />
                {preview.status === 'loading' ? (
                  <p className="relative eyebrow !text-paper-50/60">Starting camera</p>
                ) : (
                  <>
                    {user?.avatar ? (
                      <img src={user.avatar} alt="" className="relative w-24 h-24 rounded-full object-cover ring-2 ring-white/15" />
                    ) : (
                      <div className="relative w-20 h-20 rounded-full bg-paper-200 text-ink-900 flex items-center justify-center">
                        <CameraOff size={26} />
                      </div>
                    )}
                    <p className="relative text-paper-50/60 text-sm">{preview.hasVideo ? 'Camera is off' : 'No camera'}</p>
                  </>
                )}
              </div>
            )}

            <div className="absolute inset-x-0 bottom-0 p-5 bg-gradient-to-t from-black/75 to-transparent">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => preview.setAudioOn(!preview.audioOn)}
                    disabled={!preview.hasAudio}
                    aria-label={preview.audioOn ? 'Mute microphone' : 'Unmute microphone'}
                    aria-pressed={!preview.audioOn}
                    className={`w-11 h-11 rounded-full flex items-center justify-center transition-all disabled:opacity-40
                                ${preview.audioOn && preview.hasAudio ? 'bg-white/15 hover:bg-white/25 text-paper-50' : 'bg-ember-500 text-white'}`}
                  >
                    {preview.audioOn && preview.hasAudio ? <Mic size={18} /> : <MicOff size={18} />}
                  </button>
                  <button
                    onClick={() => preview.setVideoOn(!preview.videoOn)}
                    disabled={!preview.hasVideo}
                    aria-label={preview.videoOn ? 'Turn camera off' : 'Turn camera on'}
                    aria-pressed={!preview.videoOn}
                    className={`w-11 h-11 rounded-full flex items-center justify-center transition-all disabled:opacity-40
                                ${preview.videoOn && preview.hasVideo ? 'bg-white/15 hover:bg-white/25 text-paper-50' : 'bg-ember-500 text-white'}`}
                  >
                    {preview.videoOn && preview.hasVideo ? <Video size={18} /> : <VideoOff size={18} />}
                  </button>
                </div>
                {preview.hasAudio && (
                  <div className="flex items-center gap-2 flex-1 max-w-[140px]" aria-label="Microphone level">
                    <Mic size={12} className="text-paper-50/60" />
                    <div className="h-1.5 flex-1 rounded-full bg-white/15 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-ember-400 transition-[width] duration-100"
                        style={{ width: `${preview.audioOn ? Math.round(preview.level * 100) : 0}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="p-8 flex flex-col justify-center">
            <p className="eyebrow mb-3">{scheduled ? 'Scheduled meeting' : "You're invited"}</p>
            <h2 className="font-display text-[44px] leading-[1.02] tracking-tight text-ink-900 mb-3">{meeting.title}</h2>
            <p className="text-ink-500 text-sm mb-1">
              Hosted by {meeting.host?.name} · {meeting.participants?.length || 0} joined
            </p>
            {scheduled && (
              <p className="text-ember-600 text-sm mb-1">
                {scheduled.toLocaleString(undefined, { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' })}
              </p>
            )}
            {meeting.description && <p className="text-ink-600 text-sm mt-3">{meeting.description}</p>}
            <div className="mb-6" />

            {isAuthenticated ? (
              <div className="flex items-center gap-3 mb-5 p-3 rounded-2xl bg-ink-900/[0.04]">
                <UserAvatar name={user.name} src={user.avatar} className="w-10 h-10 text-lg" />
                <div className="min-w-0">
                  <p className="text-sm text-ink-900 font-medium truncate">{user.name}</p>
                  <p className="text-xs text-ink-400 truncate">Joining as yourself</p>
                </div>
              </div>
            ) : (
              <div className="mb-5">
                <label className="block text-ink-600 text-[13px] mb-2 font-medium">Your name</label>
                <input
                  type="text" value={guestName} onChange={(e) => setGuestName(e.target.value)} maxLength={50}
                  placeholder="Enter your name" className="input-field"
                  onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
                />
              </div>
            )}

            {notice && <p className="text-xs text-ink-600 bg-ember-500/10 border border-ember-500/20 rounded-xl px-3 py-2.5 mb-4">{notice}</p>}

            {(preview.devices.audioinput.length > 1 || preview.devices.videoinput.length > 1) && (
              <div className="grid gap-2.5 mb-5">
                {preview.devices.audioinput.length > 1 && (
                  <select aria-label="Microphone" className={select} value={preview.audioDeviceId} onChange={(e) => preview.selectDevice('audio', e.target.value)}>
                    {preview.devices.audioinput.map((d, i) => <option key={d.deviceId} value={d.deviceId}>{d.label || `Microphone ${i + 1}`}</option>)}
                  </select>
                )}
                {preview.devices.videoinput.length > 1 && (
                  <select aria-label="Camera" className={select} value={preview.videoDeviceId} onChange={(e) => preview.selectDevice('video', e.target.value)}>
                    {preview.devices.videoinput.map((d, i) => <option key={d.deviceId} value={d.deviceId}>{d.label || `Camera ${i + 1}`}</option>)}
                  </select>
                )}
              </div>
            )}

            <button onClick={handleJoin} className="btn-accent w-full py-3.5">
              Join meeting <ArrowRight size={16} />
            </button>

            {!isAuthenticated && (
              <p className="text-center text-ink-500 text-xs mt-5">
                Have an account? <Link to="/login" state={{ from: `/join/${roomId}` }} className="text-ink-900 underline underline-offset-4">Sign in</Link> for more features
              </p>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export default function JoinPage() {
  const { roomId }  = useParams();
  const navigate    = useNavigate();
  const { isAuthenticated, loading: authLoading } = useAuth();

  const [meeting, setMeeting]     = useState(null);
  const [loading, setLoading]     = useState(true);
  const [notFound, setNotFound]   = useState(false);

  useEffect(() => {
    getMeetingAPI(roomId)
      .then(({ data }) => setMeeting(data.meeting))
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [roomId]);

  if (loading || authLoading) return (
    <div className="min-h-screen bg-paper-100 flex items-center justify-center">
      <LogoMark className="w-12 h-12 animate-pulse-soft" />
    </div>
  );

  if (meeting?.status === 'ended') return (
    <div className="min-h-screen bg-paper-100 flex items-center justify-center px-4 text-center">
      <div>
        <p className="eyebrow mb-3">Meeting ended</p>
        <h2 className="font-display text-3xl font-semibold tracking-tight text-ink-900 mb-3">{meeting.title}</h2>
        <p className="text-ink-500 mb-9">This meeting has already finished.</p>
        <button onClick={() => navigate(isAuthenticated ? '/dashboard' : '/')} className="btn-primary">
          {isAuthenticated ? 'Back to dashboard' : 'Go home'}
        </button>
      </div>
    </div>
  );

  if (notFound) return (
    <div className="min-h-screen bg-paper-100 flex items-center justify-center px-4 text-center">
      <div>
        <div className="w-16 h-16 rounded-full bg-paper-200 flex items-center justify-center mx-auto mb-7">
          <SearchX size={24} className="text-ink-500" />
        </div>
        <p className="eyebrow mb-3">404</p>
        <h2 className="font-display text-3xl font-semibold tracking-tight text-ink-900 mb-3">Meeting not found</h2>
        <p className="text-ink-500 mb-9">This meeting doesn't exist or has ended.</p>
        <button onClick={() => navigate('/')} className="btn-primary">Go home</button>
      </div>
    </div>
  );

  return <Lobby meeting={meeting} roomId={roomId} />;
}
