import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, Bus, Phone, Printer, X } from 'lucide-react';
import { useAgencySettings } from '../../context/AgencySettingsContext';
import { formatDateTime } from '../../utils/date';

const STATUS_LABELS = {
  LOADING: 'LOADING',
  IN_TRANSIT: 'IN TRANSIT',
  ARRIVED: 'ARRIVED',
};

export default function DriverManifestPrintModal({ manifest, isOpen, onClose }) {
  const { settings } = useAgencySettings();
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    setAvatarFailed(false);
  }, [settings.avatar_url]);

  useEffect(() => {
    if (!isOpen) return undefined;

    document.body.classList.add('waybill-print-active');
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.classList.remove('waybill-print-active');
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !manifest) return null;

  const parcels = Array.isArray(manifest.parcels) ? manifest.parcels : [];
  const showAvatar = Boolean(settings.avatar_url) && !avatarFailed;

  const modalContent = (
    <div
      className="waybill-print-portal fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="driver-manifest-print-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="w-full max-w-4xl my-auto">
        {/* Top Modal Controls (Hidden in Print) */}
        <div className="waybill-no-print mb-3 bg-[#0B1120] text-white rounded-xl border border-slate-800 px-4 py-3 shadow-lg flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-indigo-600/20 border border-indigo-500/40 text-sky-400 flex items-center justify-center flex-shrink-0">
              <Bus className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2
                id="driver-manifest-print-title"
                className="font-display text-sm font-bold text-white truncate"
              >
                Printable A4 Driver Manifest Sheet
              </h2>
              <p className="text-[11px] font-mono text-slate-400 truncate">
                {manifest.manifest_code} &bull; {manifest.vehicle_plate}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print A4 Sheet</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Close print preview"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable A4 Manifest Sheet */}
        <div
          id="waybill-printable-receipt"
          className="bg-white rounded-xl border border-slate-200 shadow-2xl p-6 sm:p-8 text-[#0F172A] space-y-6"
        >
          {/* Agency & Manifest Header */}
          <div className="pb-4 border-b-2 border-slate-900 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {showAvatar ? (
                <img
                  src={settings.avatar_url}
                  alt={settings.agency_name}
                  onError={() => setAvatarFailed(true)}
                  className="w-12 h-12 rounded-xl object-cover border border-slate-300"
                />
              ) : (
                <div className="w-12 h-12 rounded-xl bg-[#0F172A] text-white flex items-center justify-center flex-shrink-0">
                  <span className="font-display font-extrabold text-xl">N</span>
                </div>
              )}
              <div>
                <h1 className="font-display text-xl font-extrabold text-[#0F172A] tracking-tight">
                  {settings.agency_name || 'ParcelTrack Logistics'}
                </h1>
                <p className="text-xs font-semibold text-slate-600">
                  {settings.primary_branch || 'Akwa Hub • Douala'}
                </p>
                {settings.support_phone && (
                  <p className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-600 mt-0.5">
                    <Phone className="w-3 h-3" />
                    <span>{settings.support_phone}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="sm:text-right space-y-1">
              <span className="inline-block text-[10px] font-bold uppercase tracking-[0.16em] px-2.5 py-0.5 rounded border border-slate-900 text-slate-900">
                Driver Dispatch Manifest
              </span>
              <div className="font-mono text-xl font-extrabold text-[#0F172A]">
                {manifest.manifest_code}
              </div>
              <div className="font-mono text-[11px] text-slate-600 tabular-nums">
                Issued: {formatDateTime(manifest.created_at)}
              </div>
            </div>
          </div>

          {/* Trip & Driver Summary Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-lg bg-slate-50 border border-slate-300 text-xs">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                Corridor
              </span>
              <div className="inline-flex items-center gap-1 font-display font-bold text-sm text-[#0F172A] mt-0.5">
                <span>{manifest.origin_city}</span>
                <ArrowRight className="w-3.5 h-3.5 text-indigo-600" />
                <span>{manifest.destination_city}</span>
              </div>
            </div>

            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                Vehicle Plate
              </span>
              <span className="font-mono font-bold text-sm text-[#0F172A] mt-0.5 block">
                {manifest.vehicle_plate}
              </span>
            </div>

            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                Driver
              </span>
              <span className="font-bold text-[#0F172A] mt-0.5 block">
                {manifest.driver_name}
              </span>
              {manifest.driver_phone && (
                <span className="font-mono text-[11px] text-slate-600 block">
                  {manifest.driver_phone}
                </span>
              )}
            </div>

            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                Status &amp; Load
              </span>
              <span className="font-bold text-[#0F172A] mt-0.5 block">
                {STATUS_LABELS[manifest.status] || manifest.status} &bull;{' '}
                <span className="font-mono">{parcels.length}</span> parcel(s)
              </span>
              {manifest.departure_time && (
                <span className="font-mono text-[11px] text-slate-600 block">
                  Dep: {manifest.departure_time}
                </span>
              )}
            </div>
          </div>

          {/* A4 Manifest Consignment Table */}
          <div className="overflow-x-auto border border-slate-300 rounded-lg">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-300 text-[10px] font-bold uppercase tracking-wider text-slate-700">
                  <th className="py-2.5 px-3 w-8">#</th>
                  <th className="py-2.5 px-3">Tracking ID</th>
                  <th className="py-2.5 px-3">Consignment</th>
                  <th className="py-2.5 px-3">Sender &amp; Phone</th>
                  <th className="py-2.5 px-3">Recipient &amp; Phone</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-center w-14">Check</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {parcels.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-8 text-center text-slate-500 italic"
                    >
                      No parcels attached to this manifest.
                    </td>
                  </tr>
                ) : (
                  parcels.map((parcel, idx) => (
                    <tr key={parcel.id ?? parcel.tracking_id}>
                      <td className="py-2.5 px-3 font-mono text-slate-500">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-3 font-mono font-bold text-[#0F172A] whitespace-nowrap">
                        {parcel.tracking_id}
                      </td>
                      <td className="py-2.5 px-3 text-slate-800 max-w-[180px]">
                        <div className="font-medium">{parcel.description}</div>
                        <div className="text-[10px] text-slate-500">
                          {parcel.origin} &rarr; {parcel.destination}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <div className="font-semibold text-slate-900">
                          {parcel.sender_name}
                        </div>
                        <div className="font-mono text-[11px] text-slate-600">
                          {parcel.sender_phone}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <div className="font-semibold text-slate-900">
                          {parcel.recipient_name}
                        </div>
                        <div className="font-mono text-[11px] text-slate-600">
                          {parcel.recipient_phone}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px] font-semibold text-slate-700 whitespace-nowrap">
                        {parcel.status}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span
                          className="inline-block w-4 h-4 border border-slate-500 rounded-xs"
                          aria-hidden="true"
                        />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Driver & Dispatcher Signature Block */}
          <div className="pt-4 border-t border-dashed border-slate-400 grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="space-y-1.5">
              <div className="h-12 border-b border-slate-500 border-dashed" />
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-700">
                Origin Branch Dispatcher
              </p>
              <p className="text-[10px] text-slate-500">
                Signature, Date &amp; Branch Stamp
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="h-12 border-b border-slate-500 border-dashed" />
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-700">
                Bus Driver ({manifest.driver_name})
              </p>
              <p className="text-[10px] text-slate-500">
                Custody Handover Signature &amp; ID
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="h-12 border-b border-slate-500 border-dashed" />
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-700">
                Destination Clerk ({manifest.destination_city})
              </p>
              <p className="text-[10px] text-slate-500">
                Arrival Verification &amp; Count Check
              </p>
            </div>
          </div>

          {/* Footer */}
          <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-[10px] text-slate-500">
            <span>ParcelTrack &bull; Powered by Nexora Solutions</span>
            <span className="font-mono">
              Manifest {manifest.manifest_code} &bull; {parcels.length} Consignment(s)
            </span>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
