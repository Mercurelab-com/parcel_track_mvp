import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bell,
  Building2,
  CheckCircle2,
  Clock,
  Globe,
  Hash,
  Loader2,
  MapPin,
  Phone,
  Plus,
  RotateCcw,
  Save,
  Sliders,
  Trash2,
  Upload,
  WifiOff,
  X,
} from 'lucide-react';
import { useAgencySettings } from '../../context/AgencySettingsContext';
import { formatDateTime } from '../../utils/date';

const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB

function ToggleSwitch({ id, checked, onChange, label, description, disabled = false }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
      <div className="space-y-0.5 min-w-0">
        <label
          htmlFor={id}
          className="text-sm font-semibold text-[#0F172A] block cursor-pointer"
        >
          {label}
        </label>
        <p className="text-xs text-slate-500 leading-relaxed">{description}</p>
      </div>

      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:ring-offset-2 cursor-pointer disabled:opacity-50 ${
          checked ? 'bg-indigo-600' : 'bg-slate-200'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );
}

export default function SettingsPage() {
  const {
    settings,
    isOfflineFallback,
    updateSettings,
    setLanguageImmediate,
    t,
  } = useAgencySettings();

  const fileInputRef = useRef(null);
  const toastTimerRef = useRef(null);

  const [formState, setFormState] = useState({
    agency_name: settings.agency_name || 'ParcelTrack Logistics',
    avatar_url: settings.avatar_url || null,
    waybill_prefix: settings.waybill_prefix || 'PT',
    support_phone: settings.support_phone || '',
    language: settings.language || 'en',
    currency: settings.currency || 'XAF',
    primary_branch: settings.primary_branch || 'Akwa Hub • Douala',
    active_cities: Array.isArray(settings.active_cities)
      ? [...settings.active_cities]
      : [],
    enable_cod: Boolean(settings.enable_cod),
    auto_whatsapp_alerts: Boolean(settings.auto_whatsapp_alerts),
  });

  const [newCity, setNewCity] = useState('');
  const [cityError, setCityError] = useState(null);
  const [avatarError, setAvatarError] = useState(null);
  const [saveError, setSaveError] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const [languageDirty, setLanguageDirty] = useState(false);

  // Sync draft form when backend settings hydrate on initial load
  const [hydratedFromUpdatedAt, setHydratedFromUpdatedAt] = useState(
    settings.updated_at
  );
  useEffect(() => {
    if (settings.updated_at !== hydratedFromUpdatedAt) {
      setFormState({
        agency_name: settings.agency_name || 'ParcelTrack Logistics',
        avatar_url: settings.avatar_url || null,
        waybill_prefix: settings.waybill_prefix || 'PT',
        support_phone: settings.support_phone || '',
        language: settings.language || 'en',
        currency: settings.currency || 'XAF',
        primary_branch: settings.primary_branch || 'Akwa Hub • Douala',
        active_cities: Array.isArray(settings.active_cities)
          ? [...settings.active_cities]
          : [],
        enable_cod: Boolean(settings.enable_cod),
        auto_whatsapp_alerts: Boolean(settings.auto_whatsapp_alerts),
      });
      setHydratedFromUpdatedAt(settings.updated_at);
    }
  }, [settings, hydratedFromUpdatedAt]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = (type, message) => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast({ type, message });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  const hasUnsavedChanges = useMemo(() => {
    const normalizeCities = (list) =>
      (Array.isArray(list) ? list : []).map((c) => c.trim()).join('|');
    return (
      languageDirty ||
      formState.agency_name.trim() !== (settings.agency_name || '').trim() ||
      (formState.avatar_url || null) !== (settings.avatar_url || null) ||
      formState.waybill_prefix.trim().toUpperCase() !==
        (settings.waybill_prefix || 'PT').trim().toUpperCase() ||
      (formState.support_phone || '').trim() !== (settings.support_phone || '').trim() ||
      formState.language !== settings.language ||
      formState.currency !== settings.currency ||
      formState.primary_branch.trim() !== (settings.primary_branch || '').trim() ||
      normalizeCities(formState.active_cities) !==
        normalizeCities(settings.active_cities) ||
      Boolean(formState.enable_cod) !== Boolean(settings.enable_cod) ||
      Boolean(formState.auto_whatsapp_alerts) !==
        Boolean(settings.auto_whatsapp_alerts)
    );
  }, [formState, settings, languageDirty]);

  const handleAvatarFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarError(null);

    if (!file.type.startsWith('image/')) {
      setAvatarError('Please select a valid image file (PNG, JPG, SVG, or WebP).');
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      setAvatarError('Logo file must be 2 MB or smaller.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFormState((prev) => ({ ...prev, avatar_url: reader.result }));
      }
    };
    reader.onerror = () => {
      setAvatarError('Unable to read the selected image file.');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleRemoveAvatar = () => {
    setAvatarError(null);
    setFormState((prev) => ({ ...prev, avatar_url: null }));
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleLanguageSelect = (lang) => {
    setFormState((prev) => ({ ...prev, language: lang }));
    setLanguageDirty(true);
    // Immediately apply language across navigation, KPI cards, and form labels
    setLanguageImmediate(lang);
  };

  const handleAddCity = () => {
    const trimmed = newCity.trim();
    setCityError(null);
    if (!trimmed) return;

    const duplicate = formState.active_cities.some(
      (c) => c.toLowerCase() === trimmed.toLowerCase()
    );
    if (duplicate) {
      setCityError(`"${trimmed}" is already in your active city list.`);
      return;
    }

    setFormState((prev) => ({
      ...prev,
      active_cities: [...prev.active_cities, trimmed],
    }));
    setNewCity('');
  };

  const handleRemoveCity = (cityToRemove) => {
    setCityError(null);
    if (formState.active_cities.length <= 1) {
      setCityError('At least one active city hub must remain configured.');
      return;
    }
    setFormState((prev) => ({
      ...prev,
      active_cities: prev.active_cities.filter((c) => c !== cityToRemove),
    }));
  };

  const handleReset = () => {
    setSaveError(null);
    setCityError(null);
    setAvatarError(null);
    setLanguageDirty(false);
    setFormState({
      agency_name: settings.agency_name || 'ParcelTrack Logistics',
      avatar_url: settings.avatar_url || null,
      waybill_prefix: settings.waybill_prefix || 'PT',
      support_phone: settings.support_phone || '',
      language: settings.language || 'en',
      currency: settings.currency || 'XAF',
      primary_branch: settings.primary_branch || 'Akwa Hub • Douala',
      active_cities: Array.isArray(settings.active_cities)
        ? [...settings.active_cities]
        : [],
      enable_cod: Boolean(settings.enable_cod),
      auto_whatsapp_alerts: Boolean(settings.auto_whatsapp_alerts),
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSaving) return;

    setSaveError(null);

    if (!formState.agency_name.trim()) {
      setSaveError('Agency Name is required.');
      return;
    }
    if (!formState.waybill_prefix.trim()) {
      setSaveError('Waybill Prefix is required.');
      return;
    }
    if (!formState.primary_branch.trim()) {
      setSaveError('Primary Branch Name is required.');
      return;
    }
    if (formState.active_cities.length === 0) {
      setSaveError('Please configure at least one active city hub.');
      return;
    }

    const payload = {
      agency_name: formState.agency_name.trim(),
      avatar_url: formState.avatar_url ? formState.avatar_url.trim() : null,
      waybill_prefix: formState.waybill_prefix.trim().toUpperCase(),
      support_phone: formState.support_phone.trim() || null,
      language: formState.language,
      currency: formState.currency.trim().toUpperCase() || 'XAF',
      primary_branch: formState.primary_branch.trim(),
      active_cities: formState.active_cities,
      enable_cod: formState.enable_cod,
      auto_whatsapp_alerts: formState.auto_whatsapp_alerts,
    };

    setIsSaving(true);
    try {
      const result = await updateSettings(payload);
      setLanguageDirty(false);
      if (result.savedRemotely) {
        showToast('success', t('settings.savedToast'));
      } else {
        showToast('warning', t('settings.savedLocalToast'));
      }
    } catch (err) {
      setSaveError(err?.message || 'Unable to save agency configuration.');
      showToast('error', err?.message || 'Unable to save agency configuration.');
    } finally {
      setIsSaving(false);
    }
  };

  const waybillPreview = `${(formState.waybill_prefix || 'PT')
    .trim()
    .toUpperCase()
    .slice(0, 10)}-BAM-8F31A2`;

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-8">
      {/* Floating Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-6 right-6 z-50 max-w-md rounded-xl border px-4 py-3 shadow-lg flex items-center gap-3 transition-all ${
            toast.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-900'
              : toast.type === 'warning'
              ? 'bg-amber-50 border-amber-200 text-amber-900'
              : 'bg-[#0B1120] border-indigo-500/40 text-white'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
          ) : toast.type === 'warning' ? (
            <WifiOff className="w-4 h-4 text-amber-600 flex-shrink-0" />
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

      {/* Page Header */}
      <section className="bg-white p-5 sm:p-6 rounded-xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-600 border border-indigo-100 font-semibold text-[11px] tracking-wider uppercase">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-600" />
            {t('settings.eyebrow')}
          </div>
          <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight">
            {t('settings.title')}
          </h1>
          <p className="text-sm text-slate-500">{t('settings.subtitle')}</p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-center">
          {isOfflineFallback && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-xs font-semibold">
              <WifiOff className="w-3.5 h-3.5" />
              <span>Offline Cache</span>
            </span>
          )}
          <div className="w-11 h-11 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 flex-shrink-0">
            <Sliders className="w-5 h-5" />
          </div>
        </div>
      </section>

      {saveError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-red-900 text-xs sm:text-sm flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
          <span className="font-medium">{saveError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Card 1: Agency Identity & Avatar */}
        <section className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center flex-shrink-0">
              <Building2 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">
                {t('settings.identityTitle')}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {t('settings.identitySub')}
              </p>
            </div>
          </div>

          <div className="p-5 sm:p-6 space-y-6">
            {/* Avatar Upload & Preview Row */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="flex-shrink-0">
                {formState.avatar_url ? (
                  <img
                    src={formState.avatar_url}
                    alt="Agency logo preview"
                    className="w-16 h-16 rounded-xl object-cover border border-indigo-200 shadow-xs bg-white"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-[#4F46E5] to-[#38BDF8] text-white flex items-center justify-center shadow-sm ring-1 ring-indigo-500/20">
                    <span className="font-display font-extrabold text-2xl">N</span>
                  </div>
                )}
              </div>

              <div className="flex-1 min-w-0 space-y-2">
                <div>
                  <span className="text-xs font-semibold text-[#0F172A] block">
                    {t('settings.avatarLabel')}
                  </span>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {t('settings.avatarHint')}
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarFileChange}
                    className="hidden"
                    id="agency-avatar-upload"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-white text-slate-700 border border-slate-200 text-xs font-semibold hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-200 transition-colors cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-indigo-600" />
                    <span>{t('settings.uploadLogo')}</span>
                  </button>

                  {formState.avatar_url && (
                    <button
                      type="button"
                      onClick={handleRemoveAvatar}
                      className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-white text-red-600 border border-red-200 text-xs font-semibold hover:bg-red-50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{t('settings.removeLogo')}</span>
                    </button>
                  )}
                </div>

                {avatarError && (
                  <p className="text-xs text-red-600 font-medium">{avatarError}</p>
                )}
              </div>
            </div>

            {/* Agency Name, Waybill Prefix, Support Phone */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5 md:col-span-2">
                <label
                  htmlFor="settings-agency-name"
                  className="text-xs font-semibold text-[#0F172A] block"
                >
                  {t('settings.agencyName')} <span className="text-red-600">*</span>
                </label>
                <input
                  id="settings-agency-name"
                  type="text"
                  required
                  maxLength={150}
                  value={formState.agency_name}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      agency_name: e.target.value,
                    }))
                  }
                  placeholder="ParcelTrack Logistics"
                  className="w-full h-10 px-3.5 rounded-lg bg-white text-sm text-slate-900 placeholder:text-slate-400 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="settings-waybill-prefix"
                    className="text-xs font-semibold text-[#0F172A] block"
                  >
                    {t('settings.waybillPrefix')}{' '}
                    <span className="text-red-600">*</span>
                  </label>
                  <span className="text-[11px] font-mono text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">
                    {waybillPreview}
                  </span>
                </div>
                <div className="relative">
                  <Hash className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <input
                    id="settings-waybill-prefix"
                    type="text"
                    required
                    maxLength={10}
                    value={formState.waybill_prefix}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        waybill_prefix: e.target.value.toUpperCase(),
                      }))
                    }
                    placeholder="PT"
                    className="w-full h-10 pl-9 pr-3 rounded-lg bg-white text-sm font-mono uppercase text-slate-900 placeholder:text-slate-400 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 transition-all"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="settings-support-phone"
                  className="text-xs font-semibold text-[#0F172A] block"
                >
                  {t('settings.supportPhone')}
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <input
                    id="settings-support-phone"
                    type="tel"
                    maxLength={30}
                    value={formState.support_phone}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        support_phone: e.target.value,
                      }))
                    }
                    placeholder="+237 677 000 000"
                    className="w-full h-10 pl-9 pr-3 rounded-lg bg-white text-sm font-mono tabular-nums text-slate-900 placeholder:text-slate-400 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 transition-all"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Card 2: Language & Regional Preferences */}
        <section className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-sky-50 border border-sky-100 text-sky-600 flex items-center justify-center flex-shrink-0">
              <Globe className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">
                {t('settings.regionalTitle')}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {t('settings.regionalSub')}
              </p>
            </div>
          </div>

          <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Language Pill Selector */}
            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-[#0F172A] block">
                {t('settings.languageLabel')}
              </span>
              <div
                role="radiogroup"
                aria-label={t('settings.languageLabel')}
                className="inline-flex w-full p-1 rounded-xl bg-slate-100 border border-slate-200"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={formState.language === 'en'}
                  onClick={() => handleLanguageSelect('en')}
                  className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    formState.language === 'en'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={formState.language === 'fr'}
                  onClick={() => handleLanguageSelect('fr')}
                  className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    formState.language === 'fr'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Français
                </button>
              </div>
            </div>

            {/* Currency */}
            <div className="space-y-1.5">
              <label
                htmlFor="settings-currency"
                className="text-xs font-semibold text-[#0F172A] block"
              >
                {t('settings.currencyLabel')}
              </label>
              <select
                id="settings-currency"
                value={formState.currency}
                onChange={(e) =>
                  setFormState((prev) => ({ ...prev, currency: e.target.value }))
                }
                className="w-full h-10 px-3 rounded-lg bg-white text-sm font-mono font-semibold text-slate-900 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 transition-all"
              >
                <option value="XAF">XAF — Central African CFA Franc</option>
                <option value="XOF">XOF — West African CFA Franc</option>
                <option value="USD">USD — US Dollar</option>
                <option value="EUR">EUR — Euro</option>
              </select>
            </div>

            {/* Timezone */}
            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-[#0F172A] block">
                {t('settings.timezoneLabel')}
              </span>
              <div className="h-10 px-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center gap-2 text-xs font-mono text-slate-700">
                <Clock className="w-3.5 h-3.5 text-indigo-600 flex-shrink-0" />
                <span className="truncate">Africa/Douala (UTC+1)</span>
              </div>
            </div>
          </div>
        </section>

        {/* Card 3: Branches & Active Cities */}
        <section className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center flex-shrink-0">
              <MapPin className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">
                {t('settings.branchesTitle')}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {t('settings.branchesSub')}
              </p>
            </div>
          </div>

          <div className="p-5 sm:p-6 space-y-5">
            <div className="space-y-1.5">
              <label
                htmlFor="settings-primary-branch"
                className="text-xs font-semibold text-[#0F172A] block"
              >
                {t('settings.primaryBranch')} <span className="text-red-600">*</span>
              </label>
              <input
                id="settings-primary-branch"
                type="text"
                required
                maxLength={150}
                value={formState.primary_branch}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    primary_branch: e.target.value,
                  }))
                }
                placeholder="Akwa Hub • Douala"
                className="w-full h-10 px-3.5 rounded-lg bg-white text-sm text-slate-900 placeholder:text-slate-400 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 transition-all"
              />
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#0F172A]">
                  {t('settings.activeCities')}
                </span>
                <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                  {formState.active_cities.length} active
                </span>
              </div>

              <div className="flex flex-wrap gap-2 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 min-h-[56px]">
                {formState.active_cities.map((city) => (
                  <span
                    key={city}
                    className="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-semibold"
                  >
                    <span>{city}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveCity(city)}
                      className="p-0.5 rounded-full hover:bg-indigo-200/70 text-indigo-600 transition-colors cursor-pointer"
                      aria-label={`Remove ${city}`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <input
                  type="text"
                  value={newCity}
                  onChange={(e) => {
                    setNewCity(e.target.value);
                    if (cityError) setCityError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCity();
                    }
                  }}
                  placeholder={t('settings.addCityPlaceholder')}
                  className="flex-1 h-10 px-3.5 rounded-lg bg-white text-sm text-slate-900 placeholder:text-slate-400 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 transition-all"
                />
                <button
                  type="button"
                  onClick={handleAddCity}
                  className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors cursor-pointer flex-shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>{t('settings.addCity')}</span>
                </button>
              </div>

              {cityError && (
                <p className="text-xs text-red-600 font-medium">{cityError}</p>
              )}
            </div>
          </div>
        </section>

        {/* Card 4: Operations & Alerts */}
        <section className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center flex-shrink-0">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">
                {t('settings.operationsTitle')}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {t('settings.operationsSub')}
              </p>
            </div>
          </div>

          <div className="p-5 sm:p-6 divide-y divide-slate-200">
            <ToggleSwitch
              id="toggle-enable-cod"
              checked={formState.enable_cod}
              onChange={(val) =>
                setFormState((prev) => ({ ...prev, enable_cod: val }))
              }
              label={t('settings.enableCod')}
              description={t('settings.enableCodDesc')}
              disabled={isSaving}
            />

            <ToggleSwitch
              id="toggle-whatsapp-alerts"
              checked={formState.auto_whatsapp_alerts}
              onChange={(val) =>
                setFormState((prev) => ({
                  ...prev,
                  auto_whatsapp_alerts: val,
                }))
              }
              label={t('settings.autoWhatsapp')}
              description={t('settings.autoWhatsappDesc')}
              disabled={isSaving}
            />
          </div>
        </section>

        {/* Sticky Save Configuration Footer Bar */}
        <div className="sticky bottom-4 z-20 rounded-xl bg-white/95 backdrop-blur-md border border-slate-200 shadow-lg p-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            {hasUnsavedChanges ? (
              <span className="inline-flex items-center gap-1.5 text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                <span>Unsaved changes</span>
              </span>
            ) : settings.updated_at ? (
              <span className="font-mono text-[11px] tabular-nums">
                Last saved: {formatDateTime(settings.updated_at)}
              </span>
            ) : (
              <span>Configuration synchronized</span>
            )}
          </div>

          <div className="flex items-center gap-2.5 justify-end">
            <button
              type="button"
              onClick={handleReset}
              disabled={isSaving || !hasUnsavedChanges}
              className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-lg bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t('settings.resetChanges')}</span>
            </button>

            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-semibold transition-colors shadow-sm cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{t('settings.saving')}</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>{t('settings.saveButton')}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
