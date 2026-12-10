import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Banknote,
  CheckCircle2,
  Clock,
  CreditCard,
  History,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  TrendingDown,
  TrendingUp,
  User,
  Wallet,
  X,
} from 'lucide-react';
import ApiErrorBanner from '../../components/common/ApiErrorBanner';
import { useAgencySettings } from '../../context/AgencySettingsContext';
import {
  closeShiftReconciliation,
  getReconciliationSummary,
  listShiftReconciliations,
} from '../../services/reconciliationService';
import { formatSignedXaf, formatXaf } from '../../utils/currency';
import { formatDateTime } from '../../utils/date';

function ShiftStatusBadge({ status }) {
  const normalized = String(status || '').toUpperCase().trim();
  if (normalized === 'SHORTAGE') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wide bg-rose-50 text-rose-700 border border-rose-200">
        <TrendingDown className="w-3 h-3" />
        <span>Shortage</span>
      </span>
    );
  }
  if (normalized === 'OVERAGE') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wide bg-amber-50 text-amber-800 border border-amber-200">
        <TrendingUp className="w-3 h-3" />
        <span>Overage</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wide bg-emerald-50 text-emerald-700 border border-emerald-200">
      <CheckCircle2 className="w-3 h-3" />
      <span>Balanced</span>
    </span>
  );
}

export default function ReconciliationPage() {
  const { settings, t } = useAgencySettings();
  const currency = settings.currency || 'XAF';
  const toastTimerRef = useRef(null);

  const [summary, setSummary] = useState(null);
  const [shifts, setShifts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const [branchName, setBranchName] = useState(
    settings.primary_branch || 'Akwa Hub • Douala'
  );
  const [clerkName, setClerkName] = useState('');
  const [declaredCash, setDeclaredCash] = useState('');
  const [declaredMomo, setDeclaredMomo] = useState('');
  const [notes, setNotes] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    setBranchName((prev) => prev || settings.primary_branch || 'Akwa Hub • Douala');
  }, [settings.primary_branch]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((type, message) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ type, message });
    toastTimerRef.current = setTimeout(() => setToast(null), 4500);
  }, []);

  const loadData = useCallback(async ({ silent = false } = {}) => {
    if (silent) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setError(null);

    try {
      const [summaryData, shiftsData] = await Promise.all([
        getReconciliationSummary(),
        listShiftReconciliations(),
      ]);
      setSummary(summaryData);
      setShifts(Array.isArray(shiftsData) ? shiftsData : []);
    } catch (err) {
      setError({
        title:
          err?.type === 'NETWORK_ERROR'
            ? 'Connection Error'
            : err?.type === 'SERVER_ERROR'
            ? 'Server Error'
            : 'Unable to Load Reconciliation Data',
        message:
          err?.message ||
          'An unexpected error occurred while fetching daily reconciliation totals.',
        type: err?.type || 'CLIENT_ERROR',
      });
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const expectedCash = Number(summary?.cash_collected_xaf ?? 0);
  const expectedMtn = Number(summary?.mtn_momo_xaf ?? 0);
  const expectedOrange = Number(summary?.orange_money_xaf ?? 0);
  const expectedMomo = Number(
    summary?.expected_momo_xaf ?? expectedMtn + expectedOrange
  );
  const expectedTotal = expectedCash + expectedMomo;

  const hasDeclaredInput = declaredCash !== '' || declaredMomo !== '';
  const declaredCashNum = Number(declaredCash) || 0;
  const declaredMomoNum = Number(declaredMomo) || 0;
  const declaredTotal = declaredCashNum + declaredMomoNum;

  const liveVariance = useMemo(() => {
    const raw = declaredTotal - expectedTotal;
    return Math.abs(raw) < 0.01 ? 0 : Math.round(raw);
  }, [declaredTotal, expectedTotal]);

  const liveStatus =
    liveVariance === 0 ? 'BALANCED' : liveVariance < 0 ? 'SHORTAGE' : 'OVERAGE';

  const handleAutoFillExpected = () => {
    setDeclaredCash(String(Math.round(expectedCash)));
    setDeclaredMomo(String(Math.round(expectedMomo)));
    setSubmitError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    setSubmitError(null);

    if (!branchName.trim()) {
      setSubmitError('Branch name is required.');
      return;
    }
    if (!clerkName.trim()) {
      setSubmitError('Clerk name is required to sign off the shift.');
      return;
    }
    if (declaredCash === '' || Number(declaredCash) < 0) {
      setSubmitError('Please enter a valid Declared Cash amount (0 or greater).');
      return;
    }
    if (declaredMomo === '' || Number(declaredMomo) < 0) {
      setSubmitError(
        'Please enter a valid Declared Mobile Money amount (0 or greater).'
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const closed = await closeShiftReconciliation({
        branch_name: branchName.trim(),
        clerk_name: clerkName.trim(),
        declared_cash_xaf: Number(declaredCash),
        declared_momo_xaf: Number(declaredMomo),
        notes: notes.trim() || null,
      });
      await loadData({ silent: true });
      setDeclaredCash('');
      setDeclaredMomo('');
      setNotes('');
      showToast(
        'success',
        `Shift ${closed.shift_code} closed (${closed.status} • Variance: ${formatSignedXaf(
          closed.variance_xaf,
          currency
        )}).`
      );
    } catch (err) {
      setSubmitError(err?.message || 'Unable to close shift reconciliation.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const summaryCards = [
    {
      key: 'cash',
      label: `${t('reconciliation.cashDrawer')} (${currency})`,
      value: formatXaf(expectedCash, currency),
      subtitle: 'Physical cash collected today',
      icon: Banknote,
      iconClasses: 'bg-emerald-50 text-emerald-600 border-emerald-200',
    },
    {
      key: 'mtn',
      label: `${t('reconciliation.mtnMomo')} (${currency})`,
      value: formatXaf(expectedMtn, currency),
      subtitle: 'MTN Mobile Money settled today',
      icon: Smartphone,
      iconClasses: 'bg-amber-50 text-amber-600 border-amber-200',
    },
    {
      key: 'orange',
      label: `${t('reconciliation.orangeMoney')} (${currency})`,
      value: formatXaf(expectedOrange, currency),
      subtitle: 'Orange Money settled today',
      icon: CreditCard,
      iconClasses: 'bg-orange-50 text-orange-600 border-orange-200',
    },
    {
      key: 'pending',
      label: `${t('reconciliation.pendingCod')} (${currency})`,
      value: formatXaf(summary?.uncollected_cod_xaf ?? 0, currency),
      subtitle: 'Uncollected CoD & pay-on-pickup',
      icon: Clock,
      iconClasses: 'bg-indigo-50 text-indigo-600 border-indigo-200',
    },
  ];

  return (
    <div className="space-y-6 pb-8">
      {/* Floating Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-6 right-6 z-50 max-w-md rounded-xl border px-4 py-3 shadow-lg flex items-center gap-3 ${
            toast.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-900'
              : 'bg-[#0B1120] border-indigo-500/40 text-white'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
          )}
          <span className="text-xs font-semibold flex-1">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="p-0.5 rounded opacity-70 hover:opacity-100 cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Header Banner */}
      <section className="bg-white p-5 sm:p-6 rounded-xl border border-slate-200 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-600 border border-indigo-100 font-semibold text-[11px] tracking-wider uppercase">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-600" />
            {t('reconciliation.eyebrow')}
          </div>
          <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight">
            {t('reconciliation.title')}
          </h1>
          <p className="text-sm text-slate-500">{t('reconciliation.subtitle')}</p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
            <span className="text-slate-500">Today&apos;s Total: </span>
            <strong className="font-mono text-[#0F172A] tabular-nums">
              {formatXaf(expectedTotal, currency)}
            </strong>
            <span className="text-slate-400 ml-1.5 font-mono text-[11px]">
              ({summary?.paid_parcel_count ?? 0} paid)
            </span>
          </div>

          <button
            type="button"
            onClick={() => loadData({ silent: true })}
            disabled={isLoading || isRefreshing}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{t('dashboard.refresh')}</span>
          </button>
        </div>
      </section>

      {error && (
        <ApiErrorBanner
          error={error}
          onRetry={() => loadData()}
          isRetrying={isLoading || isRefreshing}
        />
      )}

      {/* Top 4-Card Live System-Expected Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.key}
              className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  {card.label}
                </span>
                <div
                  className={`w-9 h-9 rounded-lg border flex items-center justify-center flex-shrink-0 ${card.iconClasses}`}
                >
                  <Icon className="w-4 h-4" />
                </div>
              </div>

              <div>
                <div className="font-mono text-2xl font-extrabold text-[#0F172A] tracking-tight tabular-nums">
                  {isLoading ? '—' : card.value}
                </div>
                <p className="text-xs text-slate-500 mt-1">{card.subtitle}</p>
              </div>
            </div>
          );
        })}
      </section>

      {/* Main Split: Close Shift Form + Shift Audit History */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Close Shift & Audit Cash Drawer Form */}
        <div className="xl:col-span-5 bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center flex-shrink-0">
                <Wallet className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#0F172A]">
                  {t('reconciliation.closeShiftTitle')}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {t('reconciliation.closeShiftSub')}
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            {/* System Expected Snapshot */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  System Expected Totals
                </span>
                <button
                  type="button"
                  onClick={handleAutoFillExpected}
                  className="text-[11px] font-semibold text-indigo-600 hover:underline cursor-pointer"
                >
                  Match expected
                </button>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Expected Cash Drawer</span>
                <span className="font-mono font-bold text-[#0F172A] tabular-nums">
                  {formatXaf(expectedCash, currency)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600">
                  Expected Mobile Money (MTN + Orange)
                </span>
                <span className="font-mono font-bold text-[#0F172A] tabular-nums">
                  {formatXaf(expectedMomo, currency)}
                </span>
              </div>
              <div className="flex items-center justify-between pt-1.5 border-t border-slate-200 font-bold">
                <span className="text-[#0F172A]">Combined Expected</span>
                <span className="font-mono text-indigo-700 tabular-nums">
                  {formatXaf(expectedTotal, currency)}
                </span>
              </div>
            </div>

            {submitError && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-900 text-xs flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
                <span>{submitError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <label
                  htmlFor="shift-clerk-name"
                  className="text-xs font-semibold text-[#0F172A] block"
                >
                  Counter Clerk Name <span className="text-red-600">*</span>
                </label>
                <div className="relative">
                  <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <input
                    id="shift-clerk-name"
                    type="text"
                    required
                    maxLength={120}
                    disabled={isSubmitting}
                    value={clerkName}
                    onChange={(e) => setClerkName(e.target.value)}
                    placeholder="e.g., Alain Mbah"
                    className="w-full h-10 pl-9 pr-3 rounded-lg bg-white text-sm text-slate-900 placeholder:text-slate-400 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="shift-branch-name"
                  className="text-xs font-semibold text-[#0F172A] block"
                >
                  Branch Name <span className="text-red-600">*</span>
                </label>
                <input
                  id="shift-branch-name"
                  type="text"
                  required
                  maxLength={150}
                  disabled={isSubmitting}
                  value={branchName}
                  onChange={(e) => setBranchName(e.target.value)}
                  placeholder="Akwa Hub • Douala"
                  className="w-full h-10 px-3 rounded-lg bg-white text-sm text-slate-900 placeholder:text-slate-400 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <label
                  htmlFor="declared-cash"
                  className="text-xs font-semibold text-[#0F172A] block"
                >
                  Declared Cash ({currency}) <span className="text-red-600">*</span>
                </label>
                <input
                  id="declared-cash"
                  type="number"
                  min="0"
                  step="100"
                  required
                  disabled={isSubmitting}
                  value={declaredCash}
                  onChange={(e) => setDeclaredCash(e.target.value)}
                  placeholder="0"
                  className="w-full h-10 px-3.5 rounded-lg bg-white text-sm font-mono tabular-nums text-slate-900 placeholder:text-slate-400 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="declared-momo"
                  className="text-xs font-semibold text-[#0F172A] block"
                >
                  Declared Mobile Money ({currency}){' '}
                  <span className="text-red-600">*</span>
                </label>
                <input
                  id="declared-momo"
                  type="number"
                  min="0"
                  step="100"
                  required
                  disabled={isSubmitting}
                  value={declaredMomo}
                  onChange={(e) => setDeclaredMomo(e.target.value)}
                  placeholder="0"
                  className="w-full h-10 px-3.5 rounded-lg bg-white text-sm font-mono tabular-nums text-slate-900 placeholder:text-slate-400 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
                />
              </div>
            </div>

            {/* Live Variance Preview Banner */}
            <div
              className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 transition-colors ${
                !hasDeclaredInput
                  ? 'bg-slate-50 border-slate-200 text-slate-600'
                  : liveStatus === 'BALANCED'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : liveStatus === 'SHORTAGE'
                  ? 'bg-rose-50 border-rose-200 text-rose-900'
                  : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {!hasDeclaredInput ? (
                  <ShieldCheck className="w-4 h-4 text-slate-400 flex-shrink-0" />
                ) : liveStatus === 'BALANCED' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                ) : liveStatus === 'SHORTAGE' ? (
                  <TrendingDown className="w-4 h-4 text-rose-600 flex-shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                )}
                <div className="text-xs">
                  <span className="font-bold block">
                    {!hasDeclaredInput
                      ? 'Live Variance Preview'
                      : liveStatus === 'BALANCED'
                      ? '0 XAF Balanced'
                      : liveStatus === 'SHORTAGE'
                      ? 'Drawer Shortage Detected'
                      : 'Drawer Overage Detected'}
                  </span>
                  <span className="text-[11px] opacity-80">
                    {!hasDeclaredInput
                      ? 'Enter physical cash and MoMo totals above'
                      : `Declared ${formatXaf(declaredTotal, currency)} vs Expected ${formatXaf(
                          expectedTotal,
                          currency
                        )}`}
                  </span>
                </div>
              </div>

              <span className="font-mono text-sm font-extrabold tabular-nums flex-shrink-0">
                {hasDeclaredInput ? formatSignedXaf(liveVariance, currency) : '—'}
              </span>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="shift-notes"
                className="text-xs font-semibold text-[#0F172A] block"
              >
                Audit Notes <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <textarea
                id="shift-notes"
                rows={2}
                maxLength={2000}
                disabled={isSubmitting}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Explain any variance, cash drop envelope ID, or handover note..."
                className="w-full p-3 rounded-lg bg-white text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-10 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-semibold transition-colors shadow-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Recording Audit...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>{t('reconciliation.submitShift')}</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Right: Shift Audit History Table */}
        <div className="xl:col-span-7 bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 flex items-center justify-center flex-shrink-0">
                <History className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#0F172A]">
                  {t('reconciliation.historyTitle')}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {t('reconciliation.historySub')}
                </p>
              </div>
            </div>

            <span className="font-mono text-xs font-bold text-slate-600 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-lg tabular-nums">
              {shifts.length} shifts
            </span>
          </div>

          {isLoading ? (
            <div className="p-5 space-y-3 animate-pulse">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-14 rounded-lg bg-slate-100" />
              ))}
            </div>
          ) : shifts.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <Wallet className="w-8 h-8 text-slate-300 mx-auto" />
              <h3 className="text-sm font-bold text-[#0F172A]">
                No shift audits closed yet
              </h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Close your first shift using the Cash Drawer Audit form to establish an immutable branch reconciliation log.
              </p>
            </div>
          ) : (
            <>
              {/* Desktop Audit Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-4">Shift &amp; Time</th>
                      <th className="py-3 px-4">Clerk &amp; Branch</th>
                      <th className="py-3 px-4 text-right">Expected</th>
                      <th className="py-3 px-4 text-right">Declared</th>
                      <th className="py-3 px-4 text-right">Variance</th>
                      <th className="py-3 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {shifts.map((shift) => {
                      const expectedSum =
                        Number(shift.expected_cash_xaf || 0) +
                        Number(shift.expected_momo_xaf || 0);
                      const declaredSum =
                        Number(shift.declared_cash_xaf || 0) +
                        Number(shift.declared_momo_xaf || 0);
                      const varianceVal = Number(shift.variance_xaf || 0);

                      return (
                        <tr key={shift.id} className="hover:bg-slate-50/70">
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="font-mono font-bold text-[#0F172A]">
                              {shift.shift_code}
                            </div>
                            <div className="font-mono text-[11px] text-slate-500 tabular-nums mt-0.5">
                              {formatDateTime(shift.closed_at)}
                            </div>
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-[#0F172A]">
                              {shift.clerk_name}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate max-w-[170px]">
                              {shift.branch_name}
                            </div>
                            {shift.notes && (
                              <div
                                className="text-[11px] text-slate-400 italic truncate max-w-[170px] mt-0.5"
                                title={shift.notes}
                              >
                                &ldquo;{shift.notes}&rdquo;
                              </div>
                            )}
                          </td>

                          <td className="py-3.5 px-4 whitespace-nowrap text-right font-mono tabular-nums">
                            <div className="font-semibold text-slate-800">
                              {formatXaf(expectedSum, currency)}
                            </div>
                            <div className="text-[10px] text-slate-500">
                              C: {formatXaf(shift.expected_cash_xaf, '')} / M:{' '}
                              {formatXaf(shift.expected_momo_xaf, '')}
                            </div>
                          </td>

                          <td className="py-3.5 px-4 whitespace-nowrap text-right font-mono tabular-nums">
                            <div className="font-semibold text-slate-800">
                              {formatXaf(declaredSum, currency)}
                            </div>
                            <div className="text-[10px] text-slate-500">
                              C: {formatXaf(shift.declared_cash_xaf, '')} / M:{' '}
                              {formatXaf(shift.declared_momo_xaf, '')}
                            </div>
                          </td>

                          <td className="py-3.5 px-4 whitespace-nowrap text-right font-mono font-bold tabular-nums">
                            <span
                              className={
                                varianceVal === 0
                                  ? 'text-emerald-700'
                                  : varianceVal < 0
                                  ? 'text-rose-700'
                                  : 'text-amber-700'
                              }
                            >
                              {formatSignedXaf(varianceVal, currency)}
                            </span>
                          </td>

                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <ShiftStatusBadge status={shift.status} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Audit Cards */}
              <div className="md:hidden divide-y divide-slate-200">
                {shifts.map((shift) => {
                  const expectedSum =
                    Number(shift.expected_cash_xaf || 0) +
                    Number(shift.expected_momo_xaf || 0);
                  const declaredSum =
                    Number(shift.declared_cash_xaf || 0) +
                    Number(shift.declared_momo_xaf || 0);
                  const varianceVal = Number(shift.variance_xaf || 0);

                  return (
                    <div key={shift.id} className="p-4 space-y-2.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold text-[#0F172A]">
                          {shift.shift_code}
                        </span>
                        <ShiftStatusBadge status={shift.status} />
                      </div>
                      <div className="text-slate-600">
                        <strong className="text-[#0F172A]">{shift.clerk_name}</strong>{' '}
                        &bull; {shift.branch_name}
                      </div>
                      <div className="grid grid-cols-3 gap-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200 font-mono text-[11px] tabular-nums">
                        <div>
                          <span className="text-slate-400 block text-[10px]">
                            Expected
                          </span>
                          <span className="font-bold text-slate-800">
                            {formatXaf(expectedSum, currency)}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px]">
                            Declared
                          </span>
                          <span className="font-bold text-slate-800">
                            {formatXaf(declaredSum, currency)}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px]">
                            Variance
                          </span>
                          <span
                            className={`font-bold ${
                              varianceVal === 0
                                ? 'text-emerald-700'
                                : varianceVal < 0
                                ? 'text-rose-700'
                                : 'text-amber-700'
                            }`}
                          >
                            {formatSignedXaf(varianceVal, currency)}
                          </span>
                        </div>
                      </div>
                      <div className="font-mono text-[11px] text-slate-500">
                        {formatDateTime(shift.closed_at)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
