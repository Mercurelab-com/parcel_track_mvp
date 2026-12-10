import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  Check,
  Copy,
  MessageCircle,
  Package,
  Phone,
  Printer,
  QrCode,
  Receipt,
  X,
} from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import { useAgencySettings } from '../../context/AgencySettingsContext';
import { formatDateTime } from '../../utils/date';
import { formatXaf, getPaymentMethodLabel } from '../../utils/currency';
import { generateQrMatrix } from '../../utils/qrCode';

function QrCodeSvg({ value, size = 136, quietZone = 4 }) {
  const qr = useMemo(() => generateQrMatrix(value), [value]);
  const totalModules = qr.size + quietZone * 2;

  const rects = useMemo(() => {
    const paths = [];
    for (let r = 0; r < qr.size; r++) {
      for (let c = 0; c < qr.size; c++) {
        if (qr.modules[r][c]) {
          paths.push(`M${c + quietZone},${r + quietZone}h1v1h-1z`);
        }
      }
    }
    return paths.join('');
  }, [qr, quietZone]);

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${totalModules} ${totalModules}`}
      width={size}
      height={size}
      shapeRendering="crispEdges"
      role="img"
      aria-label={`QR code for ${value}`}
      className="block bg-white"
    >
      <rect width={totalModules} height={totalModules} fill="#FFFFFF" />
      <path d={rects} fill="#0F172A" />
    </svg>
  );
}

function normalizeWhatsAppPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  // Default Cameroon country code (237) when a 9-digit local mobile number is given
  if (digits.length === 9 && digits.startsWith('6')) {
    return `237${digits}`;
  }
  return digits;
}

export default function WaybillModal({ parcel, isOpen, onClose }) {
  const { settings } = useAgencySettings();
  const [paperMode, setPaperMode] = useState('a4'); // 'a4' | 'thermal'
  const [copied, setCopied] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const trackingCode = parcel?.tracking_id || parcel?.tracking_code || '';

  useEffect(() => {
    setAvatarFailed(false);
  }, [settings.avatar_url]);

  useEffect(() => {
    if (!isOpen) return undefined;

    document.body.classList.add('waybill-print-active');
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.classList.remove('waybill-print-active');
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const trackingUrl = useMemo(() => {
    if (!trackingCode) return '';
    const origin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'https://parceltrack.app';
    return `${origin}/track?code=${encodeURIComponent(trackingCode)}`;
  }, [trackingCode]);

  const whatsAppUrl = useMemo(() => {
    if (!parcel || !trackingCode) return '#';
    const recipientPhone = normalizeWhatsAppPhone(parcel.recipient_phone);
    const agencyLabel = settings.agency_name || 'ParcelTrack Logistics';
    const isFrench = settings.language === 'fr';

    const message = isFrench
      ? [
          `📦 *${agencyLabel} — Bordereau de suivi*`,
          `Bonjour ${parcel.recipient_name || ''},`,
          `Votre colis (${parcel.origin} → ${parcel.destination}) a été enregistré.`,
          ``,
          `*Code de suivi:* ${trackingCode}`,
          `*Statut:* ${parcel.status || 'REGISTERED'}`,
          `*Suivre en direct:* ${trackingUrl}`,
          ``,
          `🇬🇧 Track your parcel (${parcel.origin} → ${parcel.destination}) anytime with code *${trackingCode}*: ${trackingUrl}`,
        ].join('\n')
      : [
          `📦 *${agencyLabel} — Parcel Waybill*`,
          `Hello ${parcel.recipient_name || ''},`,
          `Your parcel (${parcel.origin} → ${parcel.destination}) has been logged.`,
          ``,
          `*Tracking Code:* ${trackingCode}`,
          `*Status:* ${parcel.status || 'REGISTERED'}`,
          `*Track Live:* ${trackingUrl}`,
          ``,
          `🇫🇷 Suivez votre colis (${parcel.origin} → ${parcel.destination}) en direct avec le code *${trackingCode}* : ${trackingUrl}`,
        ].join('\n');

    const base = recipientPhone
      ? `https://wa.me/${recipientPhone}`
      : 'https://wa.me/';
    return `${base}?text=${encodeURIComponent(message)}`;
  }, [parcel, trackingCode, trackingUrl, settings.agency_name, settings.language]);

  if (!isOpen || !parcel) return null;

  const isThermal = paperMode === 'thermal';
  const showAvatar = Boolean(settings.avatar_url) && !avatarFailed;

  const handlePrint = () => {
    window.print();
  };

  const handleCopyCode = async () => {
    if (!trackingCode) return;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(trackingCode);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }
    } catch (err) {
      console.warn('Clipboard copy failed:', err);
    }
  };

  const modalContent = (
    <div
      className="waybill-print-portal fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="waybill-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        className={`w-full my-auto transition-all duration-200 ${
          isThermal ? 'max-w-[360px]' : 'max-w-2xl'
        }`}
      >
        {/* Top Modal Action Bar (Hidden in Print) */}
        <div className="waybill-no-print mb-3 bg-[#0B1120] text-white rounded-xl border border-slate-800 px-4 py-3 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-indigo-600/20 border border-indigo-500/40 text-sky-400 flex items-center justify-center flex-shrink-0">
              <QrCode className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2
                id="waybill-modal-title"
                className="font-display text-sm font-bold text-white truncate"
              >
                Printable QR Waybill &amp; Receipt
              </h2>
              <p className="text-[11px] font-mono text-slate-400 truncate">
                {trackingCode}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap justify-end">
            {/* Paper Width Preview Toggle */}
            <div
              className="inline-flex p-0.5 rounded-lg bg-[#0F172A] border border-slate-700 text-[11px] font-semibold"
              role="group"
              aria-label="Receipt print format"
            >
              <button
                type="button"
                onClick={() => setPaperMode('a4')}
                className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                  !isThermal
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                A4 Sheet
              </button>
              <button
                type="button"
                onClick={() => setPaperMode('thermal')}
                className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer inline-flex items-center gap-1 ${
                  isThermal
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Receipt className="w-3 h-3" />
                <span>80mm POS</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Close waybill modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable High-Contrast Waybill Card */}
        <div
          id="waybill-printable-receipt"
          className="bg-white rounded-xl border border-slate-200 shadow-2xl overflow-hidden text-[#0F172A]"
        >
          {/* Agency Header Strip */}
          <div
            className={`border-b-2 border-slate-900 bg-white ${
              isThermal ? 'p-4' : 'p-5 sm:p-6'
            }`}
          >
            <div
              className={`flex gap-3 ${
                isThermal
                  ? 'flex-col items-center text-center'
                  : 'flex-col sm:flex-row sm:items-center justify-between'
              }`}
            >
              <div
                className={`flex items-center gap-3 ${
                  isThermal ? 'flex-col text-center' : ''
                }`}
              >
                {showAvatar ? (
                  <img
                    src={settings.avatar_url}
                    alt={`${settings.agency_name} logo`}
                    onError={() => setAvatarFailed(true)}
                    className="w-11 h-11 rounded-xl object-cover border border-slate-300 bg-white flex-shrink-0"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-xl bg-[#0F172A] text-white flex items-center justify-center flex-shrink-0">
                    <span className="font-display font-extrabold text-lg">N</span>
                  </div>
                )}

                <div className="min-w-0">
                  <div className="font-display text-lg font-extrabold tracking-tight text-[#0F172A] leading-tight">
                    {settings.agency_name || 'ParcelTrack Logistics'}
                  </div>
                  <div className="text-xs font-semibold text-slate-600 mt-0.5">
                    {settings.primary_branch || 'Akwa Hub • Douala'}
                  </div>
                  {settings.support_phone && (
                    <div className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-600 mt-0.5">
                      <Phone className="w-3 h-3" />
                      <span>{settings.support_phone}</span>
                    </div>
                  )}
                </div>
              </div>

              <div
                className={`flex flex-col ${
                  isThermal ? 'items-center' : 'sm:items-end'
                } gap-1`}
              >
                <span className="text-[10px] font-bold uppercase tracking-[0.16em] px-2 py-0.5 rounded border border-slate-900 text-slate-900">
                  Official Waybill
                </span>
                <span className="font-mono text-[11px] text-slate-600 tabular-nums">
                  {formatDateTime(parcel.created_at)}
                </span>
              </div>
            </div>
          </div>

          {/* Tracking ID + Scannable QR Hero Block */}
          <div
            className={`border-b border-dashed border-slate-300 bg-slate-50/70 ${
              isThermal ? 'p-4' : 'p-5 sm:p-6'
            }`}
          >
            <div
              className={`flex items-center gap-4 ${
                isThermal
                  ? 'flex-col text-center'
                  : 'flex-col sm:flex-row justify-between'
              }`}
            >
              <div className="space-y-2 min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 block">
                  Consignment Tracking ID
                </span>
                <div className="flex items-center gap-2 flex-wrap justify-center sm:justify-start">
                  <span
                    className={`font-mono font-extrabold tracking-wider text-[#0F172A] tabular-nums ${
                      isThermal ? 'text-xl' : 'text-2xl sm:text-3xl'
                    }`}
                  >
                    {trackingCode}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="waybill-no-print p-1.5 rounded-md bg-white border border-slate-200 text-slate-500 hover:text-indigo-600 hover:border-indigo-200 transition-colors cursor-pointer"
                    title="Copy tracking code"
                    aria-label="Copy tracking code"
                  >
                    {copied ? (
                      <Check className="w-3.5 h-3.5 text-indigo-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>

                {/* Route Corridor */}
                <div
                  className={`inline-flex items-center gap-2 font-display font-bold text-[#0F172A] ${
                    isThermal ? 'text-base justify-center' : 'text-lg sm:text-xl'
                  }`}
                >
                  <span>{parcel.origin}</span>
                  <ArrowRight className="w-4 h-4 text-indigo-600 flex-shrink-0" />
                  <span>{parcel.destination}</span>
                </div>

                <div
                  className={`flex items-center gap-2 flex-wrap pt-0.5 ${
                    isThermal ? 'justify-center' : ''
                  }`}
                >
                  <StatusBadge status={parcel.status} />
                  {settings.enable_cod && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-700 border border-slate-300">
                      CoD Enabled ({settings.currency || 'XAF'})
                    </span>
                  )}
                </div>
              </div>

              {/* Scannable QR Code Container */}
              <div className="flex flex-col items-center gap-1.5 flex-shrink-0">
                <div className="p-2 rounded-xl bg-white border-2 border-slate-900 shadow-2xs">
                  <QrCodeSvg value={trackingUrl} size={isThermal ? 124 : 132} />
                </div>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-600">
                  Scan to Track Live
                </span>
              </div>
            </div>
          </div>

          {/* Sender / Recipient & Package Description */}
          <div className={`${isThermal ? 'p-4 space-y-3' : 'p-5 sm:p-6 space-y-4'}`}>
            <div
              className={`grid gap-3 ${
                isThermal ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'
              }`}
            >
              <div className="p-3.5 rounded-lg border border-slate-200 bg-white space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                  Sender / Consignor
                </span>
                <p className="text-sm font-bold text-[#0F172A]">
                  {parcel.sender_name || '—'}
                </p>
                <p className="text-xs font-mono text-slate-700 tabular-nums">
                  {parcel.sender_phone || '—'}
                </p>
                <p className="text-[11px] text-slate-500">
                  Origin: <strong className="text-slate-800">{parcel.origin}</strong>
                </p>
              </div>

              <div className="p-3.5 rounded-lg border border-slate-200 bg-white space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                  Recipient / Consignee
                </span>
                <p className="text-sm font-bold text-[#0F172A]">
                  {parcel.recipient_name || '—'}
                </p>
                <p className="text-xs font-mono text-slate-700 tabular-nums">
                  {parcel.recipient_phone || '—'}
                </p>
                <p className="text-[11px] text-slate-500">
                  Destination:{' '}
                  <strong className="text-slate-800">{parcel.destination}</strong>
                </p>
              </div>
            </div>

            {/* Package Description */}
            <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/60 space-y-1">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <Package className="w-3.5 h-3.5 text-slate-500" />
                <span>Package Contents / Description</span>
              </div>
              <p className="text-xs sm:text-sm font-medium text-[#0F172A] leading-relaxed">
                {parcel.description || '—'}
              </p>
            </div>

            {/* Financial Breakdown & Payment Stamp */}
            {(() => {
              const shippingFee = Number(parcel.shipping_fee || 0);
              const codAmount = Number(parcel.cod_amount || 0);
              const isPaid =
                parcel.is_paid !== undefined
                  ? Boolean(parcel.is_paid)
                  : parcel.payment_timing !== 'PAY_ON_COLLECTION';
              const isPayOnCollection =
                !isPaid || parcel.payment_timing === 'PAY_ON_COLLECTION';
              const balanceDueOnPickup = !isPaid
                ? shippingFee + codAmount
                : codAmount;
              const currency = settings.currency || 'XAF';

              return (
                <div className="p-3.5 rounded-lg border-2 border-slate-900 bg-white space-y-2.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Billing &amp; Payment Summary
                    </span>

                    {isPayOnCollection && !isPaid ? (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded border-2 border-amber-700 bg-amber-50 text-amber-900 font-mono text-[11px] font-extrabold uppercase tracking-wider">
                        PAY ON COLLECTION
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded border-2 border-emerald-700 bg-emerald-50 text-emerald-900 font-mono text-[11px] font-extrabold uppercase tracking-wider">
                        <span>PAID</span>
                        <span>&bull;</span>
                        <span>{getPaymentMethodLabel(parcel.payment_method)}</span>
                      </span>
                    )}
                  </div>

                  <div className="space-y-1 text-xs border-t border-slate-200 pt-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-600">Shipping Fee</span>
                      <span className="font-mono font-bold text-[#0F172A] tabular-nums text-right">
                        {formatXaf(shippingFee, currency)}
                      </span>
                    </div>

                    {codAmount > 0 && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-600">
                          Cash on Delivery (CoD)
                        </span>
                        <span className="font-mono font-bold text-[#0F172A] tabular-nums text-right">
                          {formatXaf(codAmount, currency)}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-dashed border-slate-300 font-bold">
                      <span className="text-[#0F172A]">
                        {balanceDueOnPickup > 0
                          ? 'Balance Due at Pickup'
                          : 'Total Paid'}
                      </span>
                      <span className="font-mono text-sm font-extrabold text-[#0F172A] tabular-nums text-right">
                        {formatXaf(
                          balanceDueOnPickup > 0
                            ? balanceDueOnPickup
                            : shippingFee + codAmount,
                          currency
                        )}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Signature & Stamp Lines */}
            <div
              className={`pt-2 border-t border-dashed border-slate-300 grid gap-4 ${
                isThermal ? 'grid-cols-1' : 'grid-cols-2'
              }`}
            >
              <div className="space-y-1.5">
                <div className="h-12 border-b border-slate-400 border-dashed" />
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
                  Sender / Intake Clerk Signature &amp; Stamp
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="h-12 border-b border-slate-400 border-dashed" />
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
                  Recipient Collection Signature &amp; ID
                </p>
              </div>
            </div>

            {/* Crisp Receipt Footer */}
            <div className="pt-2 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[10px] text-slate-500">
              <span>ParcelTrack &bull; Powered by Nexora Solutions</span>
              <span className="font-mono truncate max-w-[280px]">{trackingUrl}</span>
            </div>
          </div>

          {/* Bottom Modal Action Buttons (Hidden in Print) */}
          <div className="waybill-no-print px-5 py-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
            <a
              href={whatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold transition-colors shadow-xs"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Share via WhatsApp</span>
            </a>

            <div className="flex items-center gap-2 justify-end">
              <button
                type="button"
                onClick={onClose}
                className="h-10 px-4 rounded-lg bg-white text-slate-700 border border-slate-200 text-xs font-semibold hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Close
              </button>

              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-semibold transition-colors shadow-sm cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Print Waybill</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
