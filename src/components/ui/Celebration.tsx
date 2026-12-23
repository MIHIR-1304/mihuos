import React, { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

/** Subtle champagne/olive/ivory celebration particles — restrained quiet luxury. */
export const CelebrationBurst: React.FC<{ triggerKey: number }> = ({ triggerKey }) => {
  const particles = useMemo(() => {
    if (triggerKey === 0) return [];
    const palette = ['#9C7E54', '#6F6E57', '#45382F', '#EAE3D7', '#C6A475'];
    return Array.from({ length: 28 }).map((_, i) => {
      const angle = (Math.PI * 2 * i) / 28 + (Math.random() - 0.5) * 0.2;
      const dist = 110 + Math.random() * 190;
      return {
        id: `${triggerKey}_${i}`,
        x: Math.cos(angle) * dist,
        y: Math.sin(angle) * dist - 50,
        rotate: (Math.random() - 0.5) * 260,
        color: palette[i % palette.length],
        size: 4 + Math.random() * 5,
      };
    });
  }, [triggerKey]);

  return (
    <AnimatePresence>
      {triggerKey > 0 && (
        <div
          key={triggerKey}
          className="fixed inset-0 pointer-events-none z-[100] flex items-center justify-center overflow-hidden"
          aria-hidden="true"
        >
          {particles.map((p) => (
            <motion.span
              key={p.id}
              initial={{ x: 0, y: 0, scale: 1, opacity: 0.95, rotate: 0 }}
              animate={{
                x: p.x,
                y: p.y + 80,
                scale: 0.3,
                opacity: 0,
                rotate: p.rotate,
              }}
              transition={{ duration: 1.35, ease: [0.22, 1, 0.36, 1] }}
              style={{
                position: 'absolute',
                width: p.size,
                height: p.size,
                backgroundColor: p.color,
                borderRadius: '1px',
              }}
            />
          ))}
        </div>
      )}
    </AnimatePresence>
  );
};
