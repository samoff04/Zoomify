import { useState, useEffect, useRef, useCallback } from 'react';
import toast from 'react-hot-toast';

export const useMedia = () => {
  const [localStream, setLocalStream]     = useState(null);
  const [screenStream, setScreenStream]   = useState(null);
  const [audioEnabled, setAudioEnabled]   = useState(true);
  const [videoEnabled, setVideoEnabled]   = useState(true);
  const [screenSharing, setScreenSharing] = useState(false);
  const [mediaError, setMediaError]       = useState(null);
  const localVideoRef = useRef(null);

  const startMedia = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 1280, height: 720, facingMode: 'user' },
        audio: { echoCancellation: true, noiseSuppression: true, sampleRate: 44100 },
      });
      setLocalStream(stream);
      setMediaError(null);
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;
      return stream;
    } catch (err) {
      setMediaError(err.message);
      toast.error('Camera/mic access denied. Check permissions.');
      return null;
    }
  }, []);

  const toggleAudio = useCallback(() => {
    if (!localStream) return;
    localStream.getAudioTracks().forEach((t) => { t.enabled = !t.enabled; });
    setAudioEnabled((prev) => !prev);
  }, [localStream]);

  const toggleVideo = useCallback(() => {
    if (!localStream) return;
    localStream.getVideoTracks().forEach((t) => { t.enabled = !t.enabled; });
    setVideoEnabled((prev) => !prev);
  }, [localStream]);

  const startScreenShare = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { cursor: 'always' },
        audio: true,
      });
      setScreenStream(stream);
      setScreenSharing(true);
      stream.getVideoTracks()[0].onended = () => {
        setScreenSharing(false);
        setScreenStream(null);
      };
      return stream;
    } catch {
      toast.error('Screen share cancelled');
      return null;
    }
  }, []);

  const stopScreenShare = useCallback(() => {
    screenStream?.getTracks().forEach((t) => t.stop());
    setScreenStream(null);
    setScreenSharing(false);
  }, [screenStream]);

  const stopMedia = useCallback(() => {
    localStream?.getTracks().forEach((t) => t.stop());
    screenStream?.getTracks().forEach((t) => t.stop());
    setLocalStream(null);
    setScreenStream(null);
  }, [localStream, screenStream]);

  useEffect(() => {
    return () => {
      localStream?.getTracks().forEach((t) => t.stop());
    };
  }, [localStream]);

  return {
    localStream, screenStream, localVideoRef,
    audioEnabled, videoEnabled, screenSharing, mediaError,
    startMedia, toggleAudio, toggleVideo,
    startScreenShare, stopScreenShare, stopMedia,
  };
};