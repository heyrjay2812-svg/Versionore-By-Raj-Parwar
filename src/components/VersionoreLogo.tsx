import React, { useEffect } from 'react';
import { motion } from 'motion/react';

export function VersionoreMark({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 108 108"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="versionorePrismGrad" x1="16" y1="18" x2="92" y2="92" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8B5CF6" />
          <stop offset="100%" stopColor="#38BDF8" />
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="100" height="100" rx="22" fill="#07070D" stroke="rgba(255,255,255,0.12)" strokeWidth="2" />
      <path
        d="M22 25 L54 85 L86 25 L73 25 L54 62 L35 25 Z"
        fill="url(#versionorePrismGrad)"
      />
      <path d="M45 31 L63 31 L54 49 Z" fill="#FFFFFF" fillOpacity="0.94" />
    </svg>
  );
}

export function SplashScreen({ onComplete }: { onComplete: () => void }) {
  useEffect(() => {
    const timer = window.setTimeout(onComplete, 1300);
    return () => window.clearTimeout(timer);
  }, [onComplete]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="flex flex-col items-center gap-5"
      >
        <VersionoreMark className="w-20 h-20" />
        <div className="text-center">
          <h1 className="font-display text-2xl font-bold tracking-[0.28em] text-zinc-100">
            VERSIONORE
          </h1>
          <p className="mt-1 text-xs font-medium tracking-[0.12em] text-zinc-400">
            Developed By Raj Parwar
          </p>
          <p className="mt-2.5 text-xs font-medium tracking-[0.22em] text-sky-400">
            EXPERIENCE EVERY FRAME.
          </p>
        </div>
      </motion.div>
    </div>
  );
}
