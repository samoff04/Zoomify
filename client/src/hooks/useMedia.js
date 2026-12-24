import { useState, useEffect, useRef, useCallback } from 'react';
import toast from 'react-hot-toast';
import { createBackgroundProcessor, QUALITY_LEVELS } from '../utils/backgroundProcessor.js';

const buildAttempts = ({ audioDeviceId, videoDeviceId } = {}) => [
  {
    video: {
      width: { ideal: 1280 },
      height: { ideal: 720 },
      facingMode: 'user',
      ...(videoDeviceId ? { deviceId: { ideal: videoDeviceId } } : {}),
    },
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      ...(audioDeviceId ? { deviceId: { ideal: audioDeviceId } } : {}),
    },
  },
  { video: true, audio: true },
  { video: false, audio: true },
  { video: true, audio: false },
];

const describeError = (err) => {
  if (!navigator.mediaDevices?.getUserMedia) {
    return 'Camera and mic need HTTPS or localhost. Joining without them.';
  }
  switch (err?.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'Camera and mic are blocked. Allow them in the address bar to be seen and heard.';
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'No camera or microphone found. You joined as a viewer.';
    case 'NotReadableError':
    case 'AbortError':
      return 'Camera or mic is in use by another app. You joined as a viewer.';
    default:
      return 'Could not access camera or mic. You joined as a viewer.';
  }
};

const setTrackEnabled = (track, value) => { track.enabled = value; };

const stopTracks = (stream) => stream?.getTracks().forEach((t) => t.stop());

export const useMedia = () => {
  const [localStream, setLocalStream]     = useState(null);
  const [screenStream, setScreenStream]   = useState(null);
  const [audioEnabled, setAudioEnabled]   = useState(true);
  const [videoEnabled, setVideoEnabled]   = useState(true);
  const [screenSharing, setScreenSharing] = useState(false);
  const [mediaError, setMediaError]       = useState(null);

  const localStreamRef  = useRef(null);
  const screenStreamRef = useRef(null);
  const pendingRef      = useRef(null);
  const mountedRef      = useRef(true);
  const rawVideoRef     = useRef(null);
  const processorRef    = useRef(null);
  const bgRef           = useRef({ mode: 'none', image: '' });
  const [background, setBackgroundState] = useState('none');

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      processorRef.current?.stop();
      processorRef.current = null;
      if (rawVideoRef.current) rawVideoRef.current.stop();
      rawVideoRef.current = null;
      stopTracks(localStreamRef.current);
      stopTracks(screenStreamRef.current);
      localStreamRef.current = null;
      screenStreamRef.current = null;
    };
  }, []);

  const startMedia = useCallback((options = {}) => {
    if (localStreamRef.current) return Promise.resolve(localStreamRef.current);
    if (pendingRef.current) return pendingRef.current;

    const acquire = async () => {
      let lastError = null;
      let stream = null;

      if (navigator.mediaDevices?.getUserMedia) {
        for (const constraints of buildAttempts(options)) {
          try {
            stream = await navigator.mediaDevices.getUserMedia(constraints);
            break;
          } catch (err) {
            lastError = err;
          }
        }
      }

      if (!mountedRef.current) {
        stopTracks(stream);
        return null;
      }

      const result = stream || new MediaStream();
      const hasAudio = result.getAudioTracks().length > 0;
      const hasVideo = result.getVideoTracks().length > 0;
      const wantAudio = hasAudio && options.audio !== false;
      const wantVideo = hasVideo && options.video !== false;
      result.getAudioTracks().forEach((t) => { t.enabled = wantAudio; });
      result.getVideoTracks().forEach((t) => { t.enabled = wantVideo; });

      localStreamRef.current = result;
      setLocalStream(result);
      setAudioEnabled(wantAudio);
      setVideoEnabled(wantVideo);

      if (!hasAudio || !hasVideo) {
        const message = describeError(lastError);
        setMediaError(message);
        if (!stream) {
          toast.error(message, { duration: 6000 });
        } else {
          toast(hasAudio ? 'Camera unavailable. Joined with audio only.' : 'Microphone unavailable. Joined with video only.', { duration: 5000 });
        }
      } else {
        setMediaError(null);
      }
      return result;
    };

    pendingRef.current = acquire().finally(() => {
      pendingRef.current = null;
    });
    return pendingRef.current;
  }, []);

  const toggleAudio = useCallback(() => {
    const tracks = localStreamRef.current?.getAudioTracks() || [];
    if (!tracks.length) {
      toast.error('No microphone available');
      return null;
    }
    const next = !tracks[0].enabled;
    tracks.forEach((t) => { t.enabled = next; });
    setAudioEnabled(next);
    return next;
  }, []);

  const toggleVideo = useCallback(() => {
    const tracks = localStreamRef.current?.getVideoTracks() || [];
    if (!tracks.length) {
      toast.error('No camera available');
      return null;
    }
    const next = !tracks[0].enabled;
    tracks.forEach((t) => { t.enabled = next; });
    setVideoEnabled(next);
    return next;
  }, []);

  const switchDevice = useCallback(async (kind, deviceId) => {
    const current = localStreamRef.current;
    if (!current) return null;
    try {
      const fresh = await navigator.mediaDevices.getUserMedia({
        [kind]: { deviceId: { exact: deviceId } },
      });
      const track = kind === 'audio' ? fresh.getAudioTracks()[0] : fresh.getVideoTracks()[0];
      const wasEnabled = (kind === 'audio' ? current.getAudioTracks() : current.getVideoTracks())[0]?.enabled ?? true;
      track.enabled = wasEnabled;
      const others = kind === 'audio' ? current.getVideoTracks() : current.getAudioTracks();
      (kind === 'audio' ? current.getAudioTracks() : current.getVideoTracks()).forEach((t) => t.stop());
      let outTrack = track;
      if (kind === 'video') {
        processorRef.current?.stop();
        processorRef.current = null;
        rawVideoRef.current?.stop();
        rawVideoRef.current = track;
        if (bgRef.current.mode !== 'none') {
          try {
            processorRef.current = await createBackgroundProcessor(track, bgRef.current);
            outTrack = processorRef.current.track;
            outTrack.enabled = wasEnabled;
          } catch {
            bgRef.current = { mode: 'none', image: '' };
            setBackgroundState('none');
          }
        }
      }
      const next = new MediaStream([...others, outTrack]);
      localStreamRef.current = next;
      setLocalStream(next);
      if (kind === 'audio') setAudioEnabled(wasEnabled);
      else setVideoEnabled(wasEnabled);
      return outTrack;
    } catch {
      toast.error(`Could not switch ${kind === 'audio' ? 'microphone' : 'camera'}`);
      return null;
    }
  }, []);

  const setBackground = useCallback(async (id, image = '') => {
    const current = localStreamRef.current;
    const raw = rawVideoRef.current || current?.getVideoTracks()[0];
    if (!current || !raw) {
      toast.error('No camera available');
      return null;
    }
    rawVideoRef.current = raw;
    const wasEnabled = current.getVideoTracks()[0]?.enabled ?? true;
    const mode = id === 'none' ? 'none' : id === 'blur' ? 'blur' : 'image';
    let track = raw;
    try {
      if (mode === 'none') {
        processorRef.current?.stop();
        processorRef.current = null;
      } else if (processorRef.current) {
        await processorRef.current.setMode(mode, image);
        track = processorRef.current.track;
      } else {
        processorRef.current = await createBackgroundProcessor(raw, { mode, image });
        track = processorRef.current.track;
      }
    } catch {
      toast.error('Background effects could not start on this device');
      return null;
    }
    bgRef.current = { mode, image };
    setBackgroundState(id);
    setTrackEnabled(track, wasEnabled);
    const hadProcessed = current.getVideoTracks()[0];
    if (hadProcessed === track) return track;
    const next = new MediaStream([...current.getAudioTracks(), track]);
    localStreamRef.current = next;
    setLocalStream(next);
    return track;
  }, []);

  const setCaptureQuality = useCallback(async (levelId) => {
    const raw = rawVideoRef.current || localStreamRef.current?.getVideoTracks()[0];
    if (!raw || raw.readyState !== 'live') return;
    const level = QUALITY_LEVELS.find((l) => l.id === levelId);
    const target = level?.width ? level : QUALITY_LEVELS.find((l) => l.id === '720');
    try {
      await raw.applyConstraints({
        width: { ideal: target.width },
        height: { ideal: target.height },
        frameRate: { ideal: target.frameRate },
      });
    } catch { /* constraint not supported by this camera */ }
  }, []);

  const getCameraTrack = useCallback(
    () => localStreamRef.current?.getVideoTracks()[0] || null,
    []
  );

  const stopScreenShare = useCallback(() => {
    stopTracks(screenStreamRef.current);
    screenStreamRef.current = null;
    setScreenStream(null);
    setScreenSharing(false);
  }, []);

  const startScreenShare = useCallback(async (onEnded) => {
    if (!navigator.mediaDevices?.getDisplayMedia) {
      toast.error('Screen sharing is not supported in this browser');
      return null;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { cursor: 'always' },
        audio: false,
      });
      if (!mountedRef.current) {
        stopTracks(stream);
        return null;
      }
      screenStreamRef.current = stream;
      setScreenStream(stream);
      setScreenSharing(true);
      stream.getVideoTracks()[0].addEventListener('ended', () => {
        if (screenStreamRef.current !== stream) return;
        stopScreenShare();
        onEnded?.();
      });
      return stream;
    } catch (err) {
      if (err?.name !== 'NotAllowedError' && err?.name !== 'AbortError') {
        toast.error('Could not start screen sharing');
      }
      return null;
    }
  }, [stopScreenShare]);

  const stopMedia = useCallback(() => {
    processorRef.current?.stop();
    processorRef.current = null;
    rawVideoRef.current?.stop();
    rawVideoRef.current = null;
    bgRef.current = { mode: 'none', image: '' };
    setBackgroundState('none');
    stopTracks(localStreamRef.current);
    stopTracks(screenStreamRef.current);
    localStreamRef.current = null;
    screenStreamRef.current = null;
    setLocalStream(null);
    setScreenStream(null);
    setScreenSharing(false);
  }, []);

  return {
    localStream, screenStream,
    audioEnabled, videoEnabled, screenSharing, mediaError,
    background, setBackground, setCaptureQuality,
    startMedia, toggleAudio, toggleVideo, getCameraTrack, switchDevice,
    startScreenShare, stopScreenShare, stopMedia,
  };
};
