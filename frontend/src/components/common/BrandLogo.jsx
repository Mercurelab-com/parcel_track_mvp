import React from 'react';

/**
 * Cohesive Nexora Solutions brand mark for ParcelTrack.
 * Uses the rounded-indigo `N` emblem paired with ParcelTrack and
 * the subtle `BY NEXORA SOLUTIONS` subtitle.
 */
export default function BrandLogo({ theme = 'dark' }) {
  const isDark = theme === 'dark';

  return (
    <div className="flex items-center gap-2.5 min-w-0">
      <div
        className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#4F46E5] to-[#38BDF8] text-white flex items-center justify-center shadow-sm shadow-indigo-950/25 flex-shrink-0 ring-1 ring-white/15"
        aria-hidden="true"
      >
        <span className="font-display font-extrabold text-base leading-none tracking-tight">
          N
        </span>
      </div>

      <div className="flex flex-col min-w-0 leading-none">
        <span
          className={`font-display font-bold text-base tracking-tight truncate ${
            isDark ? 'text-white' : 'text-[#0F172A]'
          }`}
        >
          ParcelTrack
        </span>
        <span
          className={`text-[9px] font-semibold uppercase tracking-[0.14em] mt-1 truncate ${
            isDark ? 'text-sky-400/90' : 'text-slate-500'
          }`}
        >
          By Nexora Solutions
        </span>
      </div>
    </div>
  );
}
