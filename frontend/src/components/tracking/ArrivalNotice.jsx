import React from 'react';
import { CheckCircle2, CheckCheck } from 'lucide-react';

export default function ArrivalNotice({ parcel }) {
  if (parcel.status === 'ARRIVED') {
    return (
      <div className="bg-emerald-50 border-2 border-emerald-200 rounded-xl p-5 sm:p-6 text-emerald-900 shadow-sm space-y-2 animate-in fade-in duration-300">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-emerald-500/15 flex items-center justify-center text-emerald-600 flex-shrink-0">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-display font-bold text-base sm:text-lg text-emerald-900 leading-tight">
              Ready for Collection at {parcel.destination}
            </h3>
            <p className="text-xs sm:text-sm text-emerald-800/90 mt-0.5">
              The parcel has reached the {parcel.destination} destination agency and is ready for collection.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (parcel.status === 'COLLECTED') {
    return (
      <div className="bg-slate-50 border border-indigo-200/80 rounded-xl p-5 text-slate-800 shadow-2xs space-y-1">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 flex-shrink-0">
            <CheckCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-display font-bold text-sm sm:text-base text-[#0F172A]">
              Parcel Handover Completed
            </h3>
            <p className="text-xs text-slate-500">
              The parcel has been collected by the recipient.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
