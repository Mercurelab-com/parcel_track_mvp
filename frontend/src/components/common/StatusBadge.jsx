import React from 'react';
import { Check, HelpCircle } from 'lucide-react';

/**
 * Reusable semantic StatusBadge component aligned with Nexora Solutions tokens:
 * - REGISTERED:  crisp slate pill
 * - IN_TRANSIT:  sky blue pill with live pulsing indicator
 * - ARRIVED:     emerald pill
 * - COLLECTED:   indigo/slate pill with checkmark
 */
export default function StatusBadge({ status, className = '' }) {
  const normalizedStatus = (status || '').toUpperCase().trim();

  switch (normalizedStatus) {
    case 'REGISTERED':
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold tracking-wide bg-slate-100 text-slate-700 border border-slate-200 ${className}`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-slate-400 flex-shrink-0" />
          <span>Registered</span>
        </span>
      );

    case 'IN_TRANSIT':
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold tracking-wide bg-sky-50 text-sky-700 border border-sky-200 ${className}`}
        >
          <span className="relative flex h-2 w-2 flex-shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-sky-500" />
          </span>
          <span>In Transit</span>
        </span>
      );

    case 'ARRIVED':
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold tracking-wide bg-emerald-50 text-emerald-700 border border-emerald-200 ${className}`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 flex-shrink-0" />
          <span>Arrived</span>
        </span>
      );

    case 'COLLECTED':
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold tracking-wide bg-indigo-50 text-indigo-700 border border-indigo-200 ${className}`}
        >
          <Check className="w-3.5 h-3.5 text-indigo-600 flex-shrink-0" />
          <span>Collected</span>
        </span>
      );

    default:
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-500 border border-slate-200 ${className}`}
        >
          <HelpCircle className="w-3 h-3 text-slate-400 flex-shrink-0" />
          <span>{status || 'Unknown'}</span>
        </span>
      );
  }
}
