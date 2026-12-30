import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Sparkles } from 'lucide-react';

/** Return true only during January 2027 in Asia/Colombo time. */
export function isJanuary2027LK() {
  try {
    const lkDate = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Colombo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
    return lkDate.startsWith('2027-01-');
  } catch {
    const now = new Date();
    return now.getFullYear() === 2027 && now.getMonth() === 0;
  }
}

const SPARK_DOTS = [
  { x: '12%', y: '18%', size: 10, delay: 0.1 },
  { x: '84%', y: '16%', size: 12, delay: 0.35 },
  { x: '20%', y: '78%', size: 11, delay: 0.25 },
  { x: '88%', y: '74%', size: 10, delay: 0.45 },
  { x: '50%', y: '10%', size: 9, delay: 0.2 },
  { x: '8%', y: '48%', size: 8, delay: 0.5 },
  { x: '92%', y: '46%', size: 8, delay: 0.3 },
];

/**
 * Lightweight 5-second Happy New Year 2027 splash shown once per user during Jan 2027
 * between Login and entering their section, fading out automatically.
 */
export default function NewYear2027Splash({
  username = 'Team Member',
  sectionTitle = 'Dashboard',
  durationMs = 10000,
  onComplete,
}) {
  const [fadingOut, setFadingOut] = useState(false);
  const completedRef = useRef(false);

  const finish = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    onComplete?.();
  };

  useEffect(() => {
    const fadeStartMs = Math.max(1000, durationMs - 600);
    const fadeTimer = setTimeout(() => setFadingOut(true), fadeStartMs);
    const doneTimer = setTimeout(finish, durationMs);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(doneTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [durationMs]);

  const handleSkip = () => {
    setFadingOut(true);
    setTimeout(finish, 300);
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: fadingOut ? 0 : 1 }}
        transition={{ duration: fadingOut ? 0.55 : 0.35, ease: 'easeOut' }}
        className="fixed inset-0 z-[100] flex items-center justify-center bg-gradient-to-br from-[#0D381B] via-[#14532D] to-[#1B6A31] px-4 overflow-hidden select-none"
      >
        {/* Subtle decorative GPU-only glowing accents */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-24 w-80 h-80 rounded-full bg-[#FACC15]/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-[#8CC63F]/20 blur-3xl"
        />

        {SPARK_DOTS.map((s, idx) => (
          <motion.span
            key={idx}
            aria-hidden="true"
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: [0.35, 1, 0.35], scale: [0.85, 1.2, 0.85] }}
            transition={{ duration: 2.2, delay: s.delay, repeat: Infinity, ease: 'easeInOut' }}
            style={{ left: s.x, top: s.y, fontSize: `${s.size}px` }}
            className="pointer-events-none absolute text-[#FACC15]"
          >
            ✦
          </motion.span>
        ))}

        {/* Main Celebration Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="relative w-full max-w-md rounded-3xl bg-white/10 backdrop-blur-xl border border-[#FACC15]/50 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.45)] p-7 sm:p-9 text-center text-white"
        >
          {/* Lightweight SVG Golden Celebration Crest + Company Logo */}
          <div className="relative mx-auto w-24 h-24 mb-5 flex items-center justify-center">
            <motion.svg
              viewBox="0 0 120 120"
              className="absolute inset-0 w-full h-full text-[#FACC15]"
              initial={{ rotate: -10, scale: 0.85 }}
              animate={{ rotate: 0, scale: 1 }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
            >
              <circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeDasharray="6 6"
                strokeOpacity="0.65"
              />
              <path
                d="M60 4 L63 14 L60 11 L57 14 Z M60 116 L63 106 L60 109 L57 106 Z M4 60 L14 63 L11 60 L14 57 Z M116 60 L106 63 L109 60 L106 57 Z"
                fill="currentColor"
              />
            </motion.svg>
            <div className="w-16 h-16 rounded-2xl bg-white p-2 shadow-lg flex items-center justify-center">
              <img
                src="/logo.png"
                alt="Athukorala Group"
                className="w-full h-full object-contain"
              />
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FACC15] text-[#14532D] text-[11px] font-black uppercase tracking-widest mb-3 shadow-sm">
            <Sparkles size={13} /> Season&apos;s Greetings
          </div>

          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white">
            Happy New Year{' '}
            <span className="text-[#FACC15] drop-shadow-[0_2px_10px_rgba(250,204,21,0.35)]">
              2027!
            </span>
          </h1>

          <p className="text-sm sm:text-base font-bold text-[#FEF08A] mt-2">
            Welcome, {username}
          </p>

          <p className="text-xs sm:text-sm text-emerald-100/90 mt-2 leading-relaxed">
            Wishing you and the Athukorala Group team a healthy, prosperous, and successful year ahead.
          </p>

          {/* 5-second progress bar */}
          <div className="mt-6">
            <div className="w-full h-1.5 rounded-full bg-white/20 overflow-hidden">
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: durationMs / 1000, ease: 'linear' }}
                className="h-full w-full origin-left rounded-full bg-gradient-to-r from-[#FDE047] to-[#FACC15]"
              />
            </div>
            <div className="mt-3 flex items-center justify-between text-[11px] font-semibold text-emerald-100/80">
              <span>Opening {sectionTitle}...</span>
              <button
                type="button"
                onClick={handleSkip}
                className="inline-flex items-center gap-1 text-[#FEF08A] hover:text-white font-bold cursor-pointer"
              >
                Continue <ArrowRight size={12} />
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
