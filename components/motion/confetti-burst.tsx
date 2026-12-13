// components/motion/confetti-burst.tsx
"use client";

import { motion, AnimatePresence } from "framer-motion";

const COLORS = [
  "#9B7BF7", // lavender
  "#4EA8A0", // mint
  "#FBE79C", // warm cream
  "#F4A261", // peach
  "#EC4899", // blush
  "#60A5FA", // sky
];

const PARTICLES = Array.from({ length: 26 }, (_, i) => {
  const angle = (i / 26) * Math.PI * 2 + (i % 3) * 0.12;
  const dist = 85 + (i % 5) * 32;
  return {
    id: i,
    x: Math.cos(angle) * dist,
    y: Math.sin(angle) * dist - 30,
    rotate: (i % 2 === 0 ? 1 : -1) * (140 + i * 18),
    color: COLORS[i % COLORS.length],
    size: 7 + (i % 3) * 3,
    isCircle: i % 3 === 0,
  };
});

export function ConfettiBurst({
  active,
  message,
  mascotSrc = "/mascot-happy.png",
}: {
  active: boolean;
  message?: string;
  mascotSrc?: string;
}) {
  return (
    <AnimatePresence>
      {active && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center"
        >
          {/* Confetti Particles */}
          <div className="relative flex items-center justify-center">
            {PARTICLES.map((p) => (
              <motion.span
                key={p.id}
                initial={{ x: 0, y: 0, scale: 0, rotate: 0, opacity: 1 }}
                animate={{
                  x: p.x,
                  y: p.y,
                  scale: [0, 1.15, 0.9],
                  rotate: p.rotate,
                  opacity: [1, 1, 0],
                }}
                transition={{ duration: 0.85, ease: "easeOut" }}
                className="absolute"
                style={{
                  width: p.size,
                  height: p.isCircle ? p.size : p.size * 0.55,
                  borderRadius: p.isCircle ? "9999px" : "3px",
                  backgroundColor: p.color,
                }}
              />
            ))}

            {/* Celebratory Happy Mascot Pill */}
            <motion.div
              initial={{ scale: 0.6, y: 20, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.85, y: -12, opacity: 0 }}
              transition={{ type: "spring", stiffness: 420, damping: 24 }}
              className="flex flex-col items-center gap-2 rounded-[32px] bg-card/95 border border-border px-7 py-5 shadow-2xl backdrop-blur-xl"
            >
              <img
                src={mascotSrc}
                alt="Celebrating mascot"
                className="h-24 w-24 object-contain drop-shadow-md"
              />
              <span className="text-base font-bold text-card-foreground">
                {message || "Well done! ✨"}
              </span>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
