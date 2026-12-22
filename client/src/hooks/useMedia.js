import { useState, useEffect, useRef, useCallback } from 'react';
import toast from 'react-hot-toast';

const ATTEMPTS = [
  {
    video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
    audio: { echoCancellation: true, noiseSuppression: true },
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

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      stopTracks(localStreamRef.current);
      stopTracks(screenStreamRef.current);
      localStreamRef.current = null;
      screenStreamRef.current = null;
    };
  }, []);

  const startMedia = useCallback(() => {
    if (localStreamRef.current) return Promise.resolve(localStreamRef.current);
    if (pendingRef.current) return pendingRef.current;

    const acquire = async () => {
      let lastError = null;
      let stream = null;

      if (navigator.mediaDevices?.getUserMedia) {
        for (const constraints of ATTEMPTS) {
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

      localStreamRef.current = result;
      setLocalStream(result);
      setAudioEnabled(hasAudio);
      setVideoEnabled(hasVideo);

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
    startMedia, toggleAudio, toggleVideo, getCameraTrack,
    startScreenShare, stopScreenShare, stopMedia,
  };
};
