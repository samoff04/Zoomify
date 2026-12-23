import React from 'react';
import { AnimatePresence } from 'framer-motion';

export default function Stage({ tiles, layout, mainId }) {
  const count = tiles.length;

  if (layout === 'speaker' && count > 1) {
    const main = tiles.find((t) => t.id === mainId) || tiles[0];
    const rest = tiles.filter((t) => t.id !== main.id);
    return (
      <div className="h-full flex gap-3">
        <div className="flex-1 min-w-0" key={main.id}>{main.node}</div>
        <div className="w-[220px] flex-shrink-0 flex flex-col gap-3 overflow-y-auto">
          <AnimatePresence>
            {rest.map((t) => (
              <div key={t.id} className="aspect-video flex-shrink-0">{t.node}</div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    );
  }

  const cols = count === 1 ? 'grid-cols-1' : count <= 4 ? 'grid-cols-2' : 'grid-cols-3';
  return (
    <div className={`grid ${cols} gap-3 h-full auto-rows-fr`}>
      <AnimatePresence>
        {tiles.map((t) => (
          <div key={t.id} className="min-h-0">{t.node}</div>
        ))}
      </AnimatePresence>
    </div>
  );
}
