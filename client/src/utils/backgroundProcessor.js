let scriptPromise = null;

const loadScript = () => {
  if (window.SelfieSegmentation) return Promise.resolve();
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const el = document.createElement('script');
      el.src = '/mediapipe/selfie_segmentation.js';
      el.onload = resolve;
      el.onerror = () => {
        scriptPromise = null;
        reject(new Error('Background model failed to load'));
      };
      document.head.appendChild(el);
    });
  }
  return scriptPromise;
};

const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image failed to load'));
    img.src = src;
  });

const drawCover = (ctx, img, w, h) => {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const scale = Math.max(w / iw, h / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
};

export async function createBackgroundProcessor(sourceTrack, { mode, image }) {
  await loadScript();

  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.srcObject = new MediaStream([sourceTrack]);
  await video.play();

  const settings = sourceTrack.getSettings();
  const out = document.createElement('canvas');
  out.width = video.videoWidth || settings.width || 1280;
  out.height = video.videoHeight || settings.height || 720;
  const ctx = out.getContext('2d', { alpha: false, desynchronized: true });

  const person = document.createElement('canvas');
  const pctx = person.getContext('2d');

  const mask = document.createElement('canvas');
  mask.width = 256;
  mask.height = 144;
  const mctx = mask.getContext('2d');

  const feed = document.createElement('canvas');
  feed.width = 256;
  feed.height = 144;
  const fctx = feed.getContext('2d');

  const soft = document.createElement('canvas');
  soft.width = 96;
  soft.height = 54;
  const sctx = soft.getContext('2d');

  const segmenter = new window.SelfieSegmentation({ locateFile: (file) => `/mediapipe/${file}` });
  segmenter.setOptions({ modelSelection: 1 });

  const state = { mode, bg: null, stopped: false, renderTimer: null, segTimer: null, hasMask: false };

  const setImage = async (src) => {
    state.bg = src ? await loadImage(src).catch(() => null) : null;
  };
  await setImage(image);

  segmenter.onResults((results) => {
    mctx.clearRect(0, 0, mask.width, mask.height);
    mctx.drawImage(results.segmentationMask, 0, 0, mask.width, mask.height);
    state.hasMask = true;
  });

  const segLoop = async () => {
    if (state.stopped) return;
    const started = performance.now();
    if (video.readyState >= 2) {
      fctx.drawImage(video, 0, 0, feed.width, feed.height);
      try {
        await segmenter.send({ image: feed });
      } catch {
        state.stopped = true;
        return;
      }
    }
    state.segTimer = setTimeout(segLoop, Math.max(0, 1000 / 20 - (performance.now() - started)));
  };

  const render = () => {
    if (state.stopped) return;
    const started = performance.now();
    if (video.readyState >= 2) {
      const vw = video.videoWidth;
      const vh = video.videoHeight;
      if (vw && (vw !== out.width || vh !== out.height)) {
        out.width = vw;
        out.height = vh;
      }
      const w = out.width;
      const h = out.height;

      if (!state.hasMask) {
        ctx.drawImage(video, 0, 0, w, h);
      } else {
        if (state.mode === 'image' && state.bg) {
          drawCover(ctx, state.bg, w, h);
        } else {
          sctx.drawImage(video, 0, 0, soft.width, soft.height);
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(soft, 0, 0, w, h);
        }
        if (person.width !== w || person.height !== h) {
          person.width = w;
          person.height = h;
        }
        pctx.globalCompositeOperation = 'copy';
        pctx.drawImage(video, 0, 0, w, h);
        pctx.globalCompositeOperation = 'destination-in';
        pctx.drawImage(mask, 0, 0, w, h);
        ctx.drawImage(person, 0, 0);
      }
    }
    state.renderTimer = setTimeout(render, Math.max(0, 1000 / 30 - (performance.now() - started)));
  };

  const output = out.captureStream(30);
  const track = output.getVideoTracks()[0];
  track.contentHint = 'motion';
  segLoop();
  render();

  return {
    track,
    setMode: async (nextMode, nextImage) => {
      state.mode = nextMode;
      if (nextMode === 'image') await setImage(nextImage);
    },
    stop: () => {
      state.stopped = true;
      clearTimeout(state.renderTimer);
      clearTimeout(state.segTimer);
      try { segmenter.close(); } catch { /* already closed */ }
      video.srcObject = null;
      track.stop();
    },
  };
}

export const BACKGROUNDS = [
  { id: 'none', label: 'None' },
  { id: 'blur', label: 'Blur' },
  { id: 'office', label: 'Office', image: '/backgrounds/office.svg' },
  { id: 'studio', label: 'Studio', image: '/backgrounds/studio.svg' },
  { id: 'dusk', label: 'Dusk', image: '/backgrounds/dusk.svg' },
];

export const loadBackgroundPref = () => {
  try {
    return JSON.parse(localStorage.getItem('zoomify_bg')) || { id: 'none' };
  } catch {
    return { id: 'none' };
  }
};

export const saveBackgroundPref = (pref) => {
  try { localStorage.setItem('zoomify_bg', JSON.stringify(pref)); } catch { /* storage unavailable */ }
};

export const QUALITY_LEVELS = [
  { id: 'auto', label: 'Auto' },
  { id: '360', label: '360p', width: 640, height: 360, frameRate: 24, bitrate: 700000 },
  { id: '720', label: '720p', width: 1280, height: 720, frameRate: 30, bitrate: 1500000 },
  { id: '1080', label: '1080p', width: 1920, height: 1080, frameRate: 30, bitrate: 3000000 },
];

export const loadQualityPref = () => {
  try {
    const q = localStorage.getItem('zoomify_quality');
    return QUALITY_LEVELS.some((l) => l.id === q) ? q : 'auto';
  } catch {
    return 'auto';
  }
};

export const saveQualityPref = (q) => {
  try { localStorage.setItem('zoomify_quality', q); } catch { /* storage unavailable */ }
};
