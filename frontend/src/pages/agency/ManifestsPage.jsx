import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Bus,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Loader2,
  Package,
  Phone,
  Plus,
  Printer,
  RefreshCw,
  Send,
  Truck,
  User,
  X,
} from 'lucide-react';
import ApiErrorBanner from '../../components/common/ApiErrorBanner';
import StatusBadge from '../../components/common/StatusBadge';
import CreateManifestModal from '../../components/manifests/CreateManifestModal';
import DriverManifestPrintModal from '../../components/manifests/DriverManifestPrintModal';
import { useAgencySettings } from '../../context/AgencySettingsContext';
import {
  arriveManifest,
  dispatchManifest,
  listManifests,
} from '../../services/manifestService';
import { getDashboardStats, listParcels } from '../../services/parcelService';
import { formatDateTime } from '../../utils/date';

const STATUS_FILTER_KEYS = [
  { key: 'ALL', labelKey: 'manifests.filterAll' },
  { key: 'LOADING', labelKey: 'manifests.filterLoading' },
  { key: 'IN_TRANSIT', labelKey: 'manifests.filterInTransit' },
  { key: 'ARRIVED', labelKey: 'manifests.filterArrived' },
];

function ManifestStatusPill({ status }) {
  const normalized = String(status || '').toUpperCase().trim();
  if (normalized === 'IN_TRANSIT') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold tracking-wide bg-sky-50 text-sky-700 border border-sky-200">
        <span className="relative flex h-2 w-2 flex-shrink-0">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-sky-500" />
        </span>
        <span>IN TRANSIT</span>
      </span>
    );
  }
  if (normalized === 'ARRIVED') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold tracking-wide bg-emerald-50 text-emerald-700 border border-emerald-200">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 flex-shrink-0" />
        <span>ARRIVED</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold tracking-wide bg-amber-50 text-amber-800 border border-amber-200">
      <span className="w-1.5 h-1.5 rounded-full bg-amber-500 flex-shrink-0" />
      <span>LOADING</span>
    </span>
  );
}

export default function ManifestsPage() {
  const { t } = useAgencySettings();
  const toastTimerRef = useRef(null);

  const [manifests, setManifests] = useState([]);
  const [parcels, setParcels] = useState([]);
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [expandedIds, setExpandedIds] = useState({});
  const [busyActionId, setBusyActionId] = useState(null);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [printManifest, setPrintManifest] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((type, message) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ type, message });
    toastTimerRef.current = setTimeout(() => setToast(null), 4200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const loadWorkspace = useCallback(async ({ silent = false } = {}) => {
    if (silent) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setError(null);

    try {
      const [manifestData, parcelData, statsData] = await Promise.all([
        listManifests(),
        listParcels(),
        getDashboardStats(),
      ]);
      setManifests(Array.isArray(manifestData) ? manifestData : []);
      setParcels(Array.isArray(parcelData) ? parcelData : []);
      setStats(statsData || null);
    } catch (err) {
      setError({
        title:
          err?.type === 'NETWORK_ERROR'
            ? 'Connection Error'
            : err?.type === 'SERVER_ERROR'
            ? 'Server Error'
            : 'Unable to Load Manifests',
        message:
          err?.message || 'An unexpected error occurred while loading trip manifests.',
        type: err?.type || 'CLIENT_ERROR',
      });
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  // Eligible REGISTERED parcels not yet attached to any manifest
  const eligibleParcels = useMemo(
    () =>
      parcels.filter(
        (p) =>
          String(p.status || '').toUpperCase().trim() === 'REGISTERED' &&
          (p.manifest_id === null || p.manifest_id === undefined)
      ),
    [parcels]
  );

  const counts = useMemo(() => {
    const c = { ALL: manifests.length, LOADING: 0, IN_TRANSIT: 0, ARRIVED: 0 };
    manifests.forEach((m) => {
      const st = String(m.status || '').toUpperCase().trim();
      if (st in c) c[st] += 1;
    });
    return c;
  }, [manifests]);

  const filteredManifests = useMemo(() => {
    if (statusFilter === 'ALL') return manifests;
    return manifests.filter(
      (m) => String(m.status || '').toUpperCase().trim() === statusFilter
    );
  }, [manifests, statusFilter]);

  const toggleExpand = (manifestId) => {
    setExpandedIds((prev) => ({ ...prev, [manifestId]: !prev[manifestId] }));
  };

  const handleDispatch = async (manifest) => {
    if (busyActionId) return;
    setBusyActionId(`dispatch-${manifest.id}`);
    try {
      const updated = await dispatchManifest(manifest.id);
      await loadWorkspace({ silent: true });
      showToast(
        'success',
        `Manifest ${updated.manifest_code} dispatched — ${updated.parcel_count} parcel(s) marked In Transit.`
      );
    } catch (err) {
      showToast(
        'error',
        err?.message || `Failed to dispatch manifest ${manifest.manifest_code}.`
      );
    } finally {
      setBusyActionId(null);
    }
  };

  const handleArrive = async (manifest) => {
    if (busyActionId) return;
    setBusyActionId(`arrive-${manifest.id}`);
    try {
      const updated = await arriveManifest(manifest.id);
      await loadWorkspace({ silent: true });
      showToast(
        'success',
        `Manifest ${updated.manifest_code} arrived — ${updated.parcel_count} parcel(s) marked Arrived.`
      );
    } catch (err) {
      showToast(
        'error',
        err?.message || `Failed to confirm arrival for ${manifest.manifest_code}.`
      );
    } finally {
      setBusyActionId(null);
    }
  };

  const handleManifestCreated = async (created) => {
    await loadWorkspace({ silent: true });
    showToast(
      'success',
      `Created manifest ${created.manifest_code} (${created.vehicle_plate}) with ${created.parcel_count} parcel(s).`
    );
  };

  return (
    <div className="space-y-6">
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

      {/* Page Header Banner */}
      <section className="bg-white p-5 sm:p-6 rounded-xl border border-slate-200 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-600 border border-indigo-100 font-semibold text-[11px] tracking-wider uppercase">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-600" />
            {t('manifests.eyebrow')}
          </div>
          <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight">
            {t('manifests.title')}
          </h1>
          <p className="text-sm text-slate-500">{t('manifests.subtitle')}</p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => loadWorkspace({ silent: true })}
            disabled={isLoading || isRefreshing}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{t('dashboard.refresh')}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t('manifests.createNew')}</span>
          </button>
        </div>
      </section>

      {error && (
        <ApiErrorBanner
          error={error}
          onRetry={() => loadWorkspace()}
          isRetrying={isLoading || isRefreshing}
        />
      )}

      {/* Compact Fleet & Parcel Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-2xs flex items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
              Ready to Load
            </span>
            <div className="font-display text-2xl font-bold text-[#0F172A] tabular-nums mt-1">
              {isLoading ? '—' : eligibleParcels.length}
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Unassigned REGISTERED
            </p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center flex-shrink-0">
            <Package className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-2xs flex items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
              Loading Coaches
            </span>
            <div className="font-display text-2xl font-bold text-[#0F172A] tabular-nums mt-1">
              {isLoading ? '—' : counts.LOADING}
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Awaiting departure
            </p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-amber-50 border border-amber-100 text-amber-600 flex items-center justify-center flex-shrink-0">
            <Bus className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-2xs flex items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
              Buses In Transit
            </span>
            <div className="font-display text-2xl font-bold text-[#0F172A] tabular-nums mt-1">
              {isLoading ? '—' : counts.IN_TRANSIT}
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {stats ? `${stats.in_transit} parcels en route` : 'En route'}
            </p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-sky-50 border border-sky-100 text-sky-600 flex items-center justify-center flex-shrink-0">
            <Truck className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-2xs flex items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
              Arrived Manifests
            </span>
            <div className="font-display text-2xl font-bold text-[#0F172A] tabular-nums mt-1">
              {isLoading ? '—' : counts.ARRIVED}
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {stats ? `${stats.arrived} parcels at hub` : 'Completed trips'}
            </p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center flex-shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        </div>
      </section>

      {/* Filter Bar */}
      <section className="bg-white px-4 py-3.5 rounded-xl border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Filter manifests by status" className="flex items-center gap-2 flex-wrap">
          {STATUS_FILTER_KEYS.map((tab) => {
            const isActive = statusFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setStatusFilter(tab.key)}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:text-[#0F172A] hover:bg-slate-100'
                }`}
              >
                <span>{t(tab.labelKey)}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[11px] font-mono tabular-nums ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-white text-slate-500 border border-slate-200'
                  }`}
                >
                  {isLoading ? '–' : counts[tab.key] ?? 0}
                </span>
              </button>
            );
          })}
        </div>

        <span className="text-xs text-slate-500 tabular-nums">
          Showing <strong className="text-[#0F172A]">{filteredManifests.length}</strong>{' '}
          of <strong className="text-[#0F172A]">{manifests.length}</strong> manifests
        </span>
      </section>

      {/* Manifest Cards List */}
      {isLoading ? (
        <div className="space-y-4 animate-pulse">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="bg-white h-44 rounded-xl border border-slate-200"
            />
          ))}
        </div>
      ) : filteredManifests.length === 0 ? (
        <section className="bg-white rounded-xl border border-slate-200 shadow-2xs p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center mx-auto">
            <Bus className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-bold text-[#0F172A]">
              {manifests.length === 0
                ? 'No trip manifests created yet'
                : 'No manifests match this status filter'}
            </h2>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Create a bus manifest to bundle registered parcels by corridor and dispatch or confirm arrival in a single click.
            </p>
          </div>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => setIsCreateOpen(true)}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t('manifests.createNew')}</span>
            </button>
          </div>
        </section>
      ) : (
        <section className="space-y-4">
          {filteredManifests.map((manifest) => {
            const attachedParcels = Array.isArray(manifest.parcels)
              ? manifest.parcels
              : [];
            const isExpanded = Boolean(expandedIds[manifest.id]);
            const isDispatching = busyActionId === `dispatch-${manifest.id}`;
            const isArriving = busyActionId === `arrive-${manifest.id}`;

            return (
              <article
                key={manifest.id}
                className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden hover:border-indigo-200 transition-colors"
              >
                {/* Top Row: Manifest Code, Corridor, Plate & Status */}
                <div className="p-4 sm:p-5 border-b border-slate-200/80 bg-slate-50/50 flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-sm sm:text-base font-extrabold text-[#0F172A] tracking-wide">
                      {manifest.manifest_code}
                    </span>

                    <ManifestStatusPill status={manifest.status} />

                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-[#0F172A] text-white font-mono text-xs font-bold tracking-wider">
                      <Bus className="w-3.5 h-3.5 text-[#38BDF8]" />
                      <span>{manifest.vehicle_plate}</span>
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-slate-500 font-mono tabular-nums">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span>{formatDateTime(manifest.created_at)}</span>
                  </div>
                </div>

                {/* Body: Route, Driver Metadata, Parcel Count */}
                <div className="p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
                  {/* Corridor & Departure */}
                  <div className="lg:col-span-5 space-y-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      Transit Corridor
                    </span>
                    <div className="flex items-center gap-2 font-display text-lg font-bold text-[#0F172A] flex-wrap">
                      <span>{manifest.origin_city}</span>
                      <ArrowRight className="w-4 h-4 text-indigo-600 flex-shrink-0" />
                      <span>{manifest.destination_city}</span>
                    </div>
                    {manifest.departure_time && (
                      <p className="text-xs text-slate-500">
                        Departure:{' '}
                        <span className="font-mono font-medium text-slate-700">
                          {manifest.departure_time}
                        </span>
                      </p>
                    )}
                  </div>

                  {/* Driver Details */}
                  <div className="lg:col-span-4 space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      Assigned Driver
                    </span>
                    <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0F172A]">
                      <User className="w-3.5 h-3.5 text-indigo-600" />
                      <span>{manifest.driver_name}</span>
                    </div>
                    {manifest.driver_phone && (
                      <div className="flex items-center gap-1.5 text-xs font-mono text-slate-600 tabular-nums">
                        <Phone className="w-3.5 h-3.5 text-slate-400" />
                        <span>{manifest.driver_phone}</span>
                      </div>
                    )}
                  </div>

                  {/* Parcel Count & Expand Toggle */}
                  <div className="lg:col-span-3 flex lg:flex-col items-center lg:items-end justify-between gap-2">
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-indigo-50 border border-indigo-100">
                      <Package className="w-4 h-4 text-indigo-600" />
                      <span className="font-mono text-sm font-extrabold text-indigo-700 tabular-nums">
                        {manifest.parcel_count ?? attachedParcels.length}
                      </span>
                      <span className="text-xs font-semibold text-indigo-700">
                        parcel(s)
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleExpand(manifest.id)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-indigo-600 transition-colors cursor-pointer"
                    >
                      <span>{isExpanded ? 'Hide parcels' : 'Inspect parcels'}</span>
                      {isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Expandable Attached Parcels Table */}
                {isExpanded && (
                  <div className="border-t border-slate-200 bg-slate-50/50 px-4 sm:px-5 py-3.5">
                    {attachedParcels.length === 0 ? (
                      <p className="text-xs text-slate-500 italic py-2">
                        No parcels attached to this manifest.
                      </p>
                    ) : (
                      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                              <th className="py-2 px-3">Tracking ID</th>
                              <th className="py-2 px-3">Route</th>
                              <th className="py-2 px-3">Description</th>
                              <th className="py-2 px-3">Recipient</th>
                              <th className="py-2 px-3">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {attachedParcels.map((parcel) => (
                              <tr key={parcel.id ?? parcel.tracking_id}>
                                <td className="py-2.5 px-3 whitespace-nowrap">
                                  <Link
                                    to={`/parcels/${encodeURIComponent(
                                      parcel.tracking_id
                                    )}`}
                                    className="font-mono font-bold text-indigo-600 hover:underline"
                                  >
                                    {parcel.tracking_id}
                                  </Link>
                                </td>
                                <td className="py-2.5 px-3 whitespace-nowrap text-slate-700 font-medium">
                                  {parcel.origin} &rarr; {parcel.destination}
                                </td>
                                <td className="py-2.5 px-3 text-slate-700 max-w-[200px] truncate">
                                  {parcel.description}
                                </td>
                                <td className="py-2.5 px-3 whitespace-nowrap">
                                  <span className="font-medium text-slate-800">
                                    {parcel.recipient_name}
                                  </span>{' '}
                                  <span className="font-mono text-[11px] text-slate-500">
                                    ({parcel.recipient_phone})
                                  </span>
                                </td>
                                <td className="py-2.5 px-3 whitespace-nowrap">
                                  <StatusBadge status={parcel.status} />
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {/* Card Action Bar: Batch Dispatch / Arrival + Print Driver Sheet */}
                <div className="px-4 sm:px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPrintManifest(manifest)}
                    className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-lg bg-white text-slate-700 border border-slate-200 text-xs font-semibold hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-200 transition-colors cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5 text-indigo-600" />
                    <span>{t('manifests.printDriverSheet')}</span>
                  </button>

                  <div className="flex items-center gap-2 justify-end">
                    {manifest.status === 'LOADING' && (
                      <button
                        type="button"
                        onClick={() => handleDispatch(manifest)}
                        disabled={Boolean(busyActionId)}
                        className="inline-flex items-center justify-center gap-2 h-9 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors shadow-sm cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        {isDispatching ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Dispatching...</span>
                          </>
                        ) : (
                          <>
                            <Send className="w-3.5 h-3.5" />
                            <span>{t('manifests.dispatchBtn')}</span>
                          </>
                        )}
                      </button>
                    )}

                    {manifest.status === 'IN_TRANSIT' && (
                      <button
                        type="button"
                        onClick={() => handleArrive(manifest)}
                        disabled={Boolean(busyActionId)}
                        className="inline-flex items-center justify-center gap-2 h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors shadow-sm cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        {isArriving ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Confirming Arrival...</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{t('manifests.arriveBtn')}</span>
                          </>
                        )}
                      </button>
                    )}

                    {manifest.status === 'ARRIVED' && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Trip Completed — All Parcels Arrived</span>
                      </span>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Create Manifest Drawer */}
      <CreateManifestModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        eligibleParcels={eligibleParcels}
        onCreated={handleManifestCreated}
      />

      {/* Printable A4 Driver Manifest Modal */}
      <DriverManifestPrintModal
        manifest={printManifest}
        isOpen={Boolean(printManifest)}
        onClose={() => setPrintManifest(null)}
      />
    </div>
  );
}
