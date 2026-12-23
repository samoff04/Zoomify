import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { X, ZoomIn, ZoomOut, Move } from 'lucide-react';

const VIEW = 280;
const OUTPUT = 256;
const MAX_CHARS = 120000;

export default function AvatarEditor({ file, onCancel, onSave }) {
  const canvasRef = useRef(null);
  const imageRef = useRef(null);
  const dragRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const geometry = useCallback((size, z, off) => {
    const img = imageRef.current;
    const base = Math.max(size / img.width, size / img.height) * z;
    const w = img.width * base;
    const h = img.height * base;
    const ratio = size / VIEW;
    const maxX = Math.max(0, (w - size) / 2);
    const maxY = Math.max(0, (h - size) / 2);
    const x = Math.min(maxX, Math.max(-maxX, off.x * ratio));
    const y = Math.min(maxY, Math.max(-maxY, off.y * ratio));
    return { w, h, x: (size - w) / 2 + x, y: (size - h) / 2 + y };
  }, []);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      imageRef.current = img;
      setReady(true);
    };
    img.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (!ready) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const g = geometry(VIEW, zoom, offset);
    ctx.clearRect(0, 0, VIEW, VIEW);
    ctx.drawImage(imageRef.current, g.x, g.y, g.w, g.h);
  }, [ready, zoom, offset, geometry]);

  const onPointerDown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { x: e.clientX, y: e.clientY, start: offset };
  };

  const onPointerMove = (e) => {
    if (!dragRef.current) return;
    setOffset({
      x: dragRef.current.start.x + (e.clientX - dragRef.current.x),
      y: dragRef.current.start.y + (e.clientY - dragRef.current.y),
    });
  };

  const onPointerUp = () => { dragRef.current = null; };

  const save = () => {
    const out = document.createElement('canvas');
    out.width = OUTPUT;
    out.height = OUTPUT;
    const ctx = out.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, OUTPUT, OUTPUT);
    const g = geometry(OUTPUT, zoom, offset);
    ctx.drawImage(imageRef.current, g.x, g.y, g.w, g.h);
    let quality = 0.88;
    let data = out.toDataURL('image/jpeg', quality);
    while (data.length > MAX_CHARS && quality > 0.4) {
      quality -= 0.1;
      data = out.toDataURL('image/jpeg', quality);
    }
    onSave(data);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center px-4"
      onClick={onCancel}
    >
      <motion.div
        initial={{ scale: 0.96, y: 12 }}
        animate={{ scale: 1, y: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="card w-full max-w-sm !p-7"
        role="dialog"
        aria-label="Adjust profile photo"
      >
        <div className="flex items-start justify-between mb-5">
          <div>
            <p className="eyebrow mb-2">Profile photo</p>
            <h3 className="font-display text-3xl text-ink-900 tracking-tight">Frame yourself</h3>
          </div>
          <button onClick={onCancel} aria-label="Close" className="w-9 h-9 rounded-full text-ink-500 hover:text-ink-900 hover:bg-ink-900/[0.06] flex items-center justify-center">
            <X size={16} />
          </button>
        </div>

        <div className="flex justify-center mb-5">
          <div
            className="relative rounded-full overflow-hidden bg-paper-200 cursor-grab active:cursor-grabbing touch-none ring-1 ring-ink-900/15"
            style={{ width: VIEW, height: VIEW }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            <canvas ref={canvasRef} width={VIEW} height={VIEW} className="block" />
            {!ready && <div className="absolute inset-0 flex items-center justify-center text-ink-400 text-sm">Loading…</div>}
          </div>
        </div>

        <p className="flex items-center justify-center gap-1.5 text-ink-400 text-xs mb-4">
          <Move size={12} /> Drag to reposition
        </p>

        <div className="flex items-center gap-3 mb-6">
          <ZoomOut size={16} className="text-ink-400" />
          <input
            type="range"
            min="1"
            max="3"
            step="0.01"
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            aria-label="Zoom"
            className="flex-1 accent-ember-500"
          />
          <ZoomIn size={16} className="text-ink-400" />
        </div>

        <div className="flex gap-2.5">
          <button onClick={onCancel} className="btn-ghost flex-1">Cancel</button>
          <button onClick={save} disabled={!ready} className="btn-primary flex-1">Use photo</button>
        </div>
      </motion.div>
    </motion.div>
  );
}
