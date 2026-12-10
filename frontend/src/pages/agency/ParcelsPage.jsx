import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  Copy,
  Eye,
  Package,
  PackagePlus,
  QrCode,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import StatusBadge from '../../components/common/StatusBadge';
import ApiErrorBanner from '../../components/common/ApiErrorBanner';
import WaybillModal from '../../components/waybill/WaybillModal';
import { listParcels } from '../../services/parcelService';
import { formatDateTime } from '../../utils/date';
import { formatXaf, getPaymentMethodLabel } from '../../utils/currency';
import { useAgencySettings } from '../../context/AgencySettingsContext';

const STATUS_FILTER_KEYS = [
  { key: 'ALL', labelKey: 'parcels.filterAll' },
  { key: 'REGISTERED', labelKey: 'parcels.filterRegistered' },
  { key: 'IN_TRANSIT', labelKey: 'parcels.filterInTransit' },
  { key: 'ARRIVED', labelKey: 'parcels.filterArrived' },
  { key: 'COLLECTED', labelKey: 'parcels.filterCollected' },
];

const VALID_STATUS_KEYS = new Set(STATUS_FILTER_KEYS.map((f) => f.key));

function classifyError(err) {
  return {
    title:
      err?.type === 'NETWORK_ERROR'
        ? 'Connection Error'
        : err?.type === 'SERVER_ERROR'
        ? 'Server Error'
        : 'Unable to Load Parcels',
    message: err?.message || 'An unexpected error occurred while fetching parcels.',
    type: err?.type || 'CLIENT_ERROR',
  };
}

export default function ParcelsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { settings, t } = useAgencySettings();

  const initialStatusParam = (searchParams.get('status') || 'ALL').toUpperCase().trim();
  const initialStatus = VALID_STATUS_KEYS.has(initialStatusParam)
    ? initialStatusParam
    : 'ALL';

  const [parcels, setParcels] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [copiedId, setCopiedId] = useState(null);
  const [waybillParcel, setWaybillParcel] = useState(null);

  // Keep statusFilter synchronized if user navigates with a ?status= query param
  useEffect(() => {
    const param = (searchParams.get('status') || 'ALL').toUpperCase().trim();
    const nextStatus = VALID_STATUS_KEYS.has(param) ? param : 'ALL';
    setStatusFilter(nextStatus);
  }, [searchParams]);

  const loadParcels = useCallback(async ({ silent = false } = {}) => {
    if (silent) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setError(null);

    try {
      const data = await listParcels();
      setParcels(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(classifyError(err));
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadParcels();
  }, [loadParcels]);

  const handleStatusSelect = (nextStatus) => {
    setStatusFilter(nextStatus);
    if (nextStatus === 'ALL') {
      const next = new URLSearchParams(searchParams);
      next.delete('status');
      setSearchParams(next, { replace: true });
    } else {
      setSearchParams({ status: nextStatus }, { replace: true });
    }
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    handleStatusSelect('ALL');
  };

  const handleCopyTrackingId = async (e, trackingId) => {
    e.stopPropagation();
    if (!trackingId) return;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(trackingId);
        setCopiedId(trackingId);
        setTimeout(() => {
          setCopiedId((prev) => (prev === trackingId ? null : prev));
        }, 1800);
      }
    } catch (err) {
      console.warn('Clipboard write failed:', err);
    }
  };

  // Real counts per status derived strictly from the fetched parcels array
  const statusCounts = useMemo(() => {
    const counts = {
      ALL: parcels.length,
      REGISTERED: 0,
      IN_TRANSIT: 0,
      ARRIVED: 0,
      COLLECTED: 0,
    };
    parcels.forEach((parcel) => {
      const st = (parcel.status || '').toUpperCase().trim();
      if (st in counts) {
        counts[st] += 1;
      }
    });
    return counts;
  }, [parcels]);

  // Client-side search & status filtering on the fetched list
  const filteredParcels = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return parcels.filter((parcel) => {
      const parcelStatus = (parcel.status || '').toUpperCase().trim();
      if (statusFilter !== 'ALL' && parcelStatus !== statusFilter) {
        return false;
      }

      if (!query) return true;

      const searchableFields = [
        parcel.tracking_id,
        parcel.origin,
        parcel.destination,
        parcel.description,
        parcel.sender_name,
        parcel.sender_phone,
        parcel.recipient_name,
        parcel.recipient_phone,
      ];

      return searchableFields.some((field) =>
        String(field || '').toLowerCase().includes(query)
      );
    });
  }, [parcels, searchQuery, statusFilter]);

  const hasActiveFilters = searchQuery.trim().length > 0 || statusFilter !== 'ALL';

  const navigateToDetails = (trackingId) => {
    navigate(`/parcels/${encodeURIComponent(trackingId)}`);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <section className="bg-white p-5 sm:p-6 rounded-xl border border-slate-200 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-600 border border-indigo-100 font-semibold text-[11px] tracking-wider uppercase">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-600" />
            {t('parcels.eyebrow')}
          </div>
          <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight">
            {t('parcels.title')}
          </h1>
          <p className="text-sm text-slate-500">
            {t('parcels.subtitle')}
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => loadParcels({ silent: true })}
            disabled={isLoading || isRefreshing}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{t('dashboard.refresh')}</span>
          </button>

          <Link
            to="/parcels/new"
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-500 transition-colors shadow-sm"
          >
            <PackagePlus className="w-4 h-4" />
            <span>{t('dashboard.registerNew')}</span>
          </Link>
        </div>
      </section>

      {/* API Error Alert */}
      {error && (
        <ApiErrorBanner
          error={error}
          onRetry={() => loadParcels()}
          isRetrying={isLoading || isRefreshing}
        />
      )}

      {/* Search & Status Filter Bar */}
      <section
        aria-label="Search and filter parcels"
        className="bg-surface p-4 sm:p-5 rounded-[8px] border border-border shadow-2xs space-y-4"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Client-Side Search Input */}
          <div className="relative flex-1 max-w-xl">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('parcels.searchPlaceholder')}
              aria-label="Search parcels"
              className="w-full h-10 pl-9 pr-9 rounded-lg bg-slate-50 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 focus:bg-white transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-[4px] text-text-muted hover:text-primary hover:bg-surface-low cursor-pointer"
                aria-label="Clear search query"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Count & Reset Control */}
          <div className="flex items-center justify-between lg:justify-end gap-3 text-xs text-text-muted">
            <span className="tabular-nums">
              Showing <strong className="text-primary">{filteredParcels.length}</strong> of{' '}
              <strong className="text-primary">{parcels.length}</strong> parcels
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-500 hover:underline cursor-pointer"
              >
                Reset filters
              </button>
            )}
          </div>
        </div>

        {/* Status Filter Pills */}
        <div
          role="tablist"
          aria-label="Filter parcels by status"
          className="flex items-center gap-2 flex-wrap pt-1"
        >
          {STATUS_FILTER_KEYS.map((pill) => {
            const isActive = statusFilter === pill.key;
            const count = statusCounts[pill.key] ?? 0;

            return (
              <button
                key={pill.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleStatusSelect(pill.key)}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:text-[#0F172A] hover:bg-slate-100'
                }`}
              >
                <span>{t(pill.labelKey)}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[11px] font-mono tabular-nums ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-surface text-text-muted border border-border/80'
                  }`}
                >
                  {isLoading ? '–' : count}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Parcels Table / Responsive List Card */}
      <section className="bg-surface rounded-[8px] border border-border shadow-2xs overflow-hidden">
        {isLoading ? (
          <div className="p-5 space-y-3 animate-pulse">
            <div className="h-10 bg-surface-low rounded-[4px] w-full" />
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-14 bg-surface-low/80 rounded-[4px] w-full"
              />
            ))}
          </div>
        ) : !error && parcels.length === 0 ? (
          /* Empty State: Zero Parcels in System */
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-[8px] bg-surface-low border border-border flex items-center justify-center text-text-muted mx-auto">
              <Package className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-bold text-primary">
                No parcels registered yet
              </h2>
              <p className="text-xs text-text-muted max-w-md mx-auto">
                There are currently no consignments recorded in the system. Register a parcel to begin tracking it through the lifecycle.
              </p>
            </div>
            <div className="pt-2">
              <Link
                to="/parcels/new"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-500 transition-colors shadow-sm"
              >
                <PackagePlus className="w-4 h-4" />
                <span>Register New Parcel</span>
              </Link>
            </div>
          </div>
        ) : error && parcels.length === 0 ? (
          <div className="p-10 text-center text-xs text-text-muted">
            Parcels list is unavailable while the API request is failing. Use the Retry button above.
          </div>
        ) : filteredParcels.length === 0 ? (
          /* Empty State: No Filter Matches */
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-[8px] bg-surface-low border border-border flex items-center justify-center text-text-muted mx-auto">
              <Search className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-bold text-primary">
                No parcels match your filters
              </h2>
              <p className="text-xs text-text-muted max-w-md mx-auto">
                {searchQuery.trim()
                  ? `No parcels matched "${searchQuery.trim()}"`
                  : 'No parcels found'}
                {statusFilter !== 'ALL' ? ` with status ${statusFilter.replace('_', ' ')}` : ''}.
              </p>
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[4px] bg-surface-low text-primary border border-border text-xs font-semibold hover:bg-slate-200/70 transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Clear Search &amp; Filters</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Desktop Responsive Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-low border-b border-border text-[11px] font-bold uppercase tracking-wider text-text-muted">
                    <th className="py-3 px-4" scope="col">Tracking ID</th>
                    <th className="py-3 px-4" scope="col">Route</th>
                    <th className="py-3 px-4" scope="col">Description</th>
                    <th className="py-3 px-4" scope="col">Sender</th>
                    <th className="py-3 px-4" scope="col">Recipient</th>
                    <th className="py-3 px-4 text-right" scope="col">Fee / Payment</th>
                    <th className="py-3 px-4" scope="col">Status</th>
                    <th className="py-3 px-4" scope="col">Timestamps</th>
                    <th className="py-3 px-4 text-right" scope="col">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-xs">
                  {filteredParcels.map((parcel) => (
                    <tr
                      key={parcel.id ?? parcel.tracking_id}
                      onClick={() => navigateToDetails(parcel.tracking_id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          navigateToDetails(parcel.tracking_id);
                        }
                      }}
                      tabIndex={0}
                      className="hover:bg-surface-low/60 focus:outline-none focus:bg-surface-low/80 transition-colors cursor-pointer"
                    >
                      {/* Tracking ID */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <span className="font-mono font-semibold text-primary tabular-nums tracking-wide">
                            {parcel.tracking_id}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => handleCopyTrackingId(e, parcel.tracking_id)}
                            className="p-1 rounded-[4px] text-text-muted/70 hover:text-primary hover:bg-surface-low transition-colors cursor-pointer"
                            title="Copy tracking ID"
                            aria-label={`Copy tracking ID ${parcel.tracking_id}`}
                          >
                            {copiedId === parcel.tracking_id ? (
                              <Check className="w-3.5 h-3.5 text-indigo-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>

                      {/* Route */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <span className="text-text-main font-medium">{parcel.origin}</span>
                          <ArrowRight className="w-3.5 h-3.5 text-indigo-500 flex-shrink-0" />
                          <span className="text-primary font-semibold">{parcel.destination}</span>
                        </div>
                      </td>

                      {/* Description */}
                      <td className="py-3.5 px-4 max-w-[200px]">
                        <span
                          className="block text-text-main truncate"
                          title={parcel.description}
                        >
                          {parcel.description}
                        </span>
                      </td>

                      {/* Sender */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex flex-col">
                          <span className="font-semibold text-text-main">
                            {parcel.sender_name}
                          </span>
                          <span className="text-[11px] font-mono text-text-muted tabular-nums">
                            {parcel.sender_phone}
                          </span>
                        </div>
                      </td>

                      {/* Recipient */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex flex-col">
                          <span className="font-semibold text-text-main">
                            {parcel.recipient_name}
                          </span>
                          <span className="text-[11px] font-mono text-text-muted tabular-nums">
                            {parcel.recipient_phone}
                          </span>
                        </div>
                      </td>

                      {/* Fee / Payment */}
                      <td className="py-3.5 px-4 whitespace-nowrap text-right">
                        <div className="flex flex-col items-end gap-0.5">
                          <span className="font-mono font-bold text-[#0F172A] tabular-nums">
                            {formatXaf(parcel.shipping_fee, settings.currency)}
                          </span>
                          {Number(parcel.cod_amount || 0) > 0 && (
                            <span className="font-mono text-[10px] font-semibold text-indigo-700 tabular-nums">
                              CoD: {formatXaf(parcel.cod_amount, settings.currency)}
                            </span>
                          )}
                          {parcel.is_paid === false ||
                          parcel.payment_timing === 'PAY_ON_COLLECTION' ? (
                            <span className="inline-flex px-1.5 py-0.2 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold uppercase tracking-wide">
                              Pay on Collection
                            </span>
                          ) : (
                            <span className="inline-flex px-1.5 py-0.2 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold uppercase tracking-wide">
                              Paid &bull; {getPaymentMethodLabel(parcel.payment_method)}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <StatusBadge status={parcel.status} />
                      </td>

                      {/* Created & Updated Timestamps */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex flex-col font-mono text-[11px] tabular-nums">
                          <span className="text-text-main font-medium">
                            {formatDateTime(parcel.created_at)}
                          </span>
                          <span className="text-[11px] text-text-muted">
                            Updated: {formatDateTime(parcel.updated_at)}
                          </span>
                        </div>
                      </td>

                      {/* Action */}
                      <td className="py-3.5 px-4 whitespace-nowrap text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setWaybillParcel(parcel);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700 font-semibold hover:bg-indigo-100 transition-colors cursor-pointer"
                            title="Print or share QR waybill"
                            aria-label={`Open waybill for ${parcel.tracking_id}`}
                          >
                            <QrCode className="w-3.5 h-3.5" />
                            <span>Waybill</span>
                          </button>

                          <Link
                            to={`/parcels/${encodeURIComponent(parcel.tracking_id)}`}
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-[#0F172A] font-semibold hover:bg-slate-100 transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5 text-slate-500" />
                            <span>View Details</span>
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List */}
            <div className="md:hidden divide-y divide-border">
              {filteredParcels.map((parcel) => (
                <div
                  key={parcel.id ?? parcel.tracking_id}
                  onClick={() => navigateToDetails(parcel.tracking_id)}
                  className="p-4 space-y-3 hover:bg-surface-low/50 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-1.5">
                      <span className="font-mono text-sm font-bold text-primary tabular-nums">
                        {parcel.tracking_id}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => handleCopyTrackingId(e, parcel.tracking_id)}
                        className="p-1 rounded-[4px] text-text-muted hover:text-primary"
                        aria-label={`Copy tracking ID ${parcel.tracking_id}`}
                      >
                        {copiedId === parcel.tracking_id ? (
                          <Check className="w-3.5 h-3.5 text-indigo-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                    <StatusBadge status={parcel.status} />
                  </div>

                  <div className="flex items-center gap-1.5 text-xs font-semibold text-primary">
                    <span>{parcel.origin}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-indigo-500 flex-shrink-0" />
                    <span>{parcel.destination}</span>
                  </div>

                  <p className="text-xs text-text-main">{parcel.description}</p>

                  <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {parcel.is_paid === false ||
                      parcel.payment_timing === 'PAY_ON_COLLECTION' ? (
                        <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold uppercase">
                          Pay on Collection
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold uppercase">
                          Paid &bull; {getPaymentMethodLabel(parcel.payment_method)}
                        </span>
                      )}
                      {Number(parcel.cod_amount || 0) > 0 && (
                        <span className="font-mono text-[11px] text-indigo-700 font-semibold tabular-nums">
                          CoD: {formatXaf(parcel.cod_amount, settings.currency)}
                        </span>
                      )}
                    </div>
                    <span className="font-mono font-bold text-[#0F172A] tabular-nums">
                      {formatXaf(parcel.shipping_fee, settings.currency)}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 p-2.5 rounded-[4px] bg-surface-low border border-border/60 text-[11px]">
                    <div className="min-w-0">
                      <span className="text-text-muted block uppercase font-bold tracking-wider text-[10px]">
                        Sender
                      </span>
                      <span className="font-semibold text-text-main block truncate">
                        {parcel.sender_name}
                      </span>
                      <span className="font-mono text-text-muted tabular-nums">
                        {parcel.sender_phone}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <span className="text-text-muted block uppercase font-bold tracking-wider text-[10px]">
                        Recipient
                      </span>
                      <span className="font-semibold text-text-main block truncate">
                        {parcel.recipient_name}
                      </span>
                      <span className="font-mono text-text-muted tabular-nums">
                        {parcel.recipient_phone}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1 text-[11px] text-text-muted">
                    <div className="flex flex-col font-mono tabular-nums">
                      <span>Created: {formatDateTime(parcel.created_at)}</span>
                      <span>Updated: {formatDateTime(parcel.updated_at)}</span>
                    </div>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setWaybillParcel(parcel);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700 font-semibold cursor-pointer"
                        aria-label={`Open waybill for ${parcel.tracking_id}`}
                      >
                        <QrCode className="w-3.5 h-3.5" />
                        <span>Waybill</span>
                      </button>
                      <Link
                        to={`/parcels/${encodeURIComponent(parcel.tracking_id)}`}
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-[#0F172A] font-semibold"
                      >
                        <span>View Details</span>
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      {/* Printable QR Waybill Modal */}
      <WaybillModal
        parcel={waybillParcel}
        isOpen={Boolean(waybillParcel)}
        onClose={() => setWaybillParcel(null)}
      />
    </div>
  );
}
