import React, { useEffect, useState } from 'react';

/**
 * Cohesive Nexora Solutions brand mark for ParcelTrack.
 * Dynamically renders an agency's uploaded avatar/logo when provided,
 * falling back to Nexora's rounded-indigo `N` emblem.
 */
export default function BrandLogo({
  theme = 'dark',
  agencyName = 'ParcelTrack',
  avatarUrl = null,
}) {
  const isDark = theme === 'dark';
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [avatarUrl]);

  const showImage = Boolean(avatarUrl) && !imgFailed;
  const displayName =
    typeof agencyName === 'string' && agencyName.trim()
      ? agencyName.trim()
      : 'ParcelTrack';

  return (
    <div className="flex items-center gap-2.5 min-w-0">
      {showImage ? (
        <div className="w-9 h-9 rounded-xl overflow-hidden bg-slate-900 border border-indigo-500/40 shadow-sm flex-shrink-0">
          <img
            src={avatarUrl}
            alt={`${displayName} logo`}
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        </div>
      ) : (
        <div
          className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#4F46E5] to-[#38BDF8] text-white flex items-center justify-center shadow-sm shadow-indigo-950/25 flex-shrink-0 ring-1 ring-white/15"
          aria-hidden="true"
        >
          <span className="font-display font-extrabold text-base leading-none tracking-tight">
            N
          </span>
        </div>
      )}

      <div className="flex flex-col min-w-0 leading-none">
        <span
          className={`font-display font-bold text-sm sm:text-base tracking-tight truncate ${
            isDark ? 'text-white' : 'text-[#0F172A]'
          }`}
          title={displayName}
        >
          {displayName}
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
