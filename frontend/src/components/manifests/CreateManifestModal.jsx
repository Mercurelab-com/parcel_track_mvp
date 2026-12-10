import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  ArrowRight,
  Bus,
  Check,
  Clock,
  Filter,
  Loader2,
  MapPin,
  Package,
  Phone,
  User,
  X,
} from 'lucide-react';
import { useAgencySettings } from '../../context/AgencySettingsContext';
import { createManifest } from '../../services/manifestService';

const FALLBACK_CITIES = [
  'Bamenda',
  'Douala',
  'Yaoundé',
  'Bafoussam',
  'Buea',
  'Limbe',
];

export default function CreateManifestModal({
  isOpen,
  onClose,
  eligibleParcels = [],
  onCreated,
}) {
  const { settings } = useAgencySettings();

  const activeCities = useMemo(() => {
    const base =
      Array.isArray(settings.active_cities) && settings.active_cities.length > 0
        ? settings.active_cities
        : FALLBACK_CITIES;
    // Also merge any cities present on eligible parcels so no parcel is unreachable
    const seen = new Set(base.map((c) => c.toLowerCase()));
    const combined = [...base];
    eligibleParcels.forEach((p) => {
      [p.origin, p.destination].forEach((city) => {
        const trimmed = String(city || '').trim();
        if (trimmed && !seen.has(trimmed.toLowerCase())) {
          seen.add(trimmed.toLowerCase());
          combined.push(trimmed);
        }
      });
    });
    return combined;
  }, [settings.active_cities, eligibleParcels]);

  const [originCity, setOriginCity] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [vehiclePlate, setVehiclePlate] = useState('');
  const [driverName, setDriverName] = useState('');
  const [driverPhone, setDriverPhone] = useState('');
  const [departureTime, setDepartureTime] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [filterByCorridor, setFilterByCorridor] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  // Reset modal form state cleanly each time it opens
  useEffect(() => {
    if (!isOpen) return undefined;
    setOriginCity(activeCities[0] || '');
    setDestinationCity(activeCities[1] || '');
    setVehiclePlate('');
    setDriverName('');
    setDriverPhone('');
    setDepartureTime('');
    setSelectedIds([]);
    setFilterByCorridor(true);
    setSubmitError(null);

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-filter eligible REGISTERED parcels by selected corridor
  const displayedParcels = useMemo(() => {
    if (!filterByCorridor) return eligibleParcels;
    const orig = originCity.trim().toLowerCase();
    const dest = destinationCity.trim().toLowerCase();
    return eligibleParcels.filter((p) => {
      const pOrig = String(p.origin || '').trim().toLowerCase();
      const pDest = String(p.destination || '').trim().toLowerCase();
      if (orig && pOrig !== orig) return false;
      if (dest && pDest !== dest) return false;
      return true;
    });
  }, [eligibleParcels, filterByCorridor, originCity, destinationCity]);

  // Keep selectedIds pruned to still-eligible parcels if corridor changes
  const selectedIdSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const visibleSelectedCount = useMemo(
    () => displayedParcels.filter((p) => selectedIdSet.has(p.id)).length,
    [displayedParcels, selectedIdSet]
  );

  const toggleParcel = (parcelId) => {
    setSelectedIds((prev) =>
      prev.includes(parcelId)
        ? prev.filter((id) => id !== parcelId)
        : [...prev, parcelId]
    );
  };

  const handleSelectAllVisible = () => {
    const visibleIds = displayedParcels.map((p) => p.id);
    setSelectedIds((prev) => {
      const merged = new Set([...prev, ...visibleIds]);
      return Array.from(merged);
    });
  };

  const handleClearSelection = () => {
    setSelectedIds([]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    setSubmitError(null);

    if (!originCity.trim() || !destinationCity.trim()) {
      setSubmitError('Please select both Origin City and Destination City.');
      return;
    }
    if (!vehiclePlate.trim()) {
      setSubmitError('Vehicle Plate Number is required (e.g., LT-492-AB).');
      return;
    }
    if (!driverName.trim()) {
      setSubmitError('Driver Name is required.');
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await createManifest({
        origin_city: originCity.trim(),
        destination_city: destinationCity.trim(),
        vehicle_plate: vehiclePlate.trim().toUpperCase(),
        driver_name: driverName.trim(),
        driver_phone: driverPhone.trim() || null,
        departure_time: departureTime.trim() || null,
        parcel_ids: selectedIds,
      });
      onCreated?.(created);
      onClose?.();
    } catch (err) {
      setSubmitError(err?.message || 'Unable to create trip manifest.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const modalContent = (
    <div
      className="fixed inset-0 z-[90] flex justify-end bg-slate-950/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-manifest-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose?.();
      }}
    >
      <div className="w-full max-w-xl bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col overflow-hidden">
        {/* Drawer Header */}
        <div className="px-5 sm:px-6 py-4 bg-[#0B1120] text-white border-b border-slate-800 flex items-center justify-between gap-3 flex-shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#4F46E5] to-[#38BDF8] text-white flex items-center justify-center flex-shrink-0">
              <Bus className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="create-manifest-title"
                className="font-display text-base font-bold text-white truncate"
              >
                Create Trip Manifest
              </h2>
              <p className="text-xs text-slate-400 truncate">
                Assign bus details and load registered parcels onto this departure.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Close create manifest drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form
          id="create-manifest-form"
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6"
        >
          {submitError && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
              <span className="font-medium">{submitError}</span>
            </div>
          )}

          {/* Corridor Selection */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                1. Route Corridor
              </span>
              {originCity && destinationCity && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100 text-[11px] font-semibold">
                  <span>{originCity}</span>
                  <ArrowRight className="w-3 h-3" />
                  <span>{destinationCity}</span>
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <label
                  htmlFor="manifest-origin"
                  className="text-xs font-semibold text-[#0F172A] block"
                >
                  Origin City <span className="text-red-600">*</span>
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <select
                    id="manifest-origin"
                    value={originCity}
                    onChange={(e) => setOriginCity(e.target.value)}
                    disabled={isSubmitting}
                    className="w-full h-10 pl-9 pr-3 rounded-lg bg-white text-sm text-slate-900 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
                  >
                    <option value="">Select origin...</option>
                    {activeCities.map((city) => (
                      <option key={`orig-${city}`} value={city}>
                        {city}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="manifest-destination"
                  className="text-xs font-semibold text-[#0F172A] block"
                >
                  Destination City <span className="text-red-600">*</span>
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-indigo-600 pointer-events-none" />
                  <select
                    id="manifest-destination"
                    value={destinationCity}
                    onChange={(e) => setDestinationCity(e.target.value)}
                    disabled={isSubmitting}
                    className="w-full h-10 pl-9 pr-3 rounded-lg bg-white text-sm text-slate-900 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
                  >
                    <option value="">Select destination...</option>
                    {activeCities.map((city) => (
                      <option key={`dest-${city}`} value={city}>
                        {city}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Bus & Driver Details */}
          <div className="space-y-3 pt-2 border-t border-slate-200">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
              2. Vehicle &amp; Driver Details
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <label
                  htmlFor="manifest-plate"
                  className="text-xs font-semibold text-[#0F172A] block"
                >
                  Vehicle Plate Number <span className="text-red-600">*</span>
                </label>
                <input
                  id="manifest-plate"
                  type="text"
                  required
                  maxLength={40}
                  value={vehiclePlate}
                  onChange={(e) => setVehiclePlate(e.target.value.toUpperCase())}
                  disabled={isSubmitting}
                  placeholder="e.g., LT-492-AB"
                  className="w-full h-10 px-3.5 rounded-lg bg-white text-sm font-mono uppercase text-slate-900 placeholder:text-slate-400 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="manifest-departure"
                  className="text-xs font-semibold text-[#0F172A] block"
                >
                  Departure Time <span className="text-slate-400 font-normal">(optional)</span>
                </label>
                <div className="relative">
                  <Clock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <input
                    id="manifest-departure"
                    type="text"
                    maxLength={60}
                    value={departureTime}
                    onChange={(e) => setDepartureTime(e.target.value)}
                    disabled={isSubmitting}
                    placeholder="e.g., 08:30 AM Express"
                    className="w-full h-10 pl-9 pr-3 rounded-lg bg-white text-sm text-slate-900 placeholder:text-slate-400 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="manifest-driver-name"
                  className="text-xs font-semibold text-[#0F172A] block"
                >
                  Driver Name <span className="text-red-600">*</span>
                </label>
                <div className="relative">
                  <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <input
                    id="manifest-driver-name"
                    type="text"
                    required
                    maxLength={120}
                    value={driverName}
                    onChange={(e) => setDriverName(e.target.value)}
                    disabled={isSubmitting}
                    placeholder="e.g., Emmanuel Tabi"
                    className="w-full h-10 pl-9 pr-3 rounded-lg bg-white text-sm text-slate-900 placeholder:text-slate-400 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="manifest-driver-phone"
                  className="text-xs font-semibold text-[#0F172A] block"
                >
                  Driver Phone <span className="text-slate-400 font-normal">(optional)</span>
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <input
                    id="manifest-driver-phone"
                    type="tel"
                    maxLength={30}
                    value={driverPhone}
                    onChange={(e) => setDriverPhone(e.target.value)}
                    disabled={isSubmitting}
                    placeholder="+237 677 889 900"
                    className="w-full h-10 pl-9 pr-3 rounded-lg bg-white text-sm font-mono tabular-nums text-slate-900 placeholder:text-slate-400 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Multi-Select Checklist of Eligible REGISTERED Parcels */}
          <div className="space-y-3 pt-2 border-t border-slate-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                  3. Assign Registered Parcels
                </span>
                <p className="text-xs text-slate-500 mt-0.5">
                  <strong className="font-mono text-indigo-600">{selectedIds.length}</strong>{' '}
                  parcel(s) selected &bull; {displayedParcels.length} matching corridor
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setFilterByCorridor((prev) => !prev)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                    filterByCorridor
                      ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <Filter className="w-3 h-3" />
                  <span>
                    {filterByCorridor ? 'Matching Corridor' : 'All Registered'}
                  </span>
                </button>

                {displayedParcels.length > 0 && (
                  <button
                    type="button"
                    onClick={
                      visibleSelectedCount === displayedParcels.length
                        ? handleClearSelection
                        : handleSelectAllVisible
                    }
                    className="text-[11px] font-semibold text-indigo-600 hover:underline cursor-pointer"
                  >
                    {visibleSelectedCount === displayedParcels.length
                      ? 'Clear all'
                      : 'Select all'}
                  </button>
                )}
              </div>
            </div>

            {displayedParcels.length === 0 ? (
              <div className="p-6 rounded-xl bg-slate-50 border border-dashed border-slate-300 text-center space-y-2">
                <Package className="w-6 h-6 text-slate-400 mx-auto" />
                <p className="text-xs font-semibold text-slate-700">
                  {eligibleParcels.length === 0
                    ? 'No unassigned REGISTERED parcels available.'
                    : `No REGISTERED parcels match ${originCity || 'any'} → ${
                        destinationCity || 'any'
                      }.`}
                </p>
                {eligibleParcels.length > 0 && filterByCorridor && (
                  <button
                    type="button"
                    onClick={() => setFilterByCorridor(false)}
                    className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
                  >
                    Show all {eligibleParcels.length} unassigned registered parcel(s)
                  </button>
                )}
              </div>
            ) : (
              <div className="border border-slate-200 rounded-xl divide-y divide-slate-200 max-h-64 overflow-y-auto">
                {displayedParcels.map((parcel) => {
                  const isChecked = selectedIdSet.has(parcel.id);
                  return (
                    <label
                      key={parcel.id}
                      className={`flex items-start gap-3 p-3 cursor-pointer transition-colors ${
                        isChecked ? 'bg-indigo-50/60' : 'bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="pt-0.5">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleParcel(parcel.id)}
                          disabled={isSubmitting}
                          className="sr-only"
                        />
                        <span
                          className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${
                            isChecked
                              ? 'bg-indigo-600 border-indigo-600 text-white'
                              : 'bg-white border-slate-300'
                          }`}
                        >
                          {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-bold text-[#0F172A]">
                            {parcel.tracking_id}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600">
                            <span>{parcel.origin}</span>
                            <ArrowRight className="w-3 h-3 text-indigo-500" />
                            <span>{parcel.destination}</span>
                          </span>
                        </div>
                        <p className="text-xs text-slate-700 truncate">
                          {parcel.description}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          Recipient: {parcel.recipient_name}{' '}
                          <span className="font-mono">({parcel.recipient_phone})</span>
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        </form>

        {/* Sticky Drawer Footer */}
        <div className="px-5 sm:px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 flex-shrink-0">
          <div className="text-xs text-slate-600">
            <span className="font-mono font-bold text-[#0F172A]">
              {selectedIds.length}
            </span>{' '}
            parcel(s) assigned
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="h-10 px-4 rounded-lg bg-white text-slate-700 border border-slate-200 text-xs font-semibold hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="submit"
              form="create-manifest-form"
              disabled={isSubmitting}
              className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-semibold transition-colors shadow-sm cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Creating Manifest...</span>
                </>
              ) : (
                <>
                  <Bus className="w-4 h-4" />
                  <span>Create Manifest</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
