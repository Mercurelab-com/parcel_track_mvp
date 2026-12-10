import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  fetchAgencySettings,
  updateAgencySettingsApi,
} from '../services/settingsService';
import { createTranslator } from '../utils/i18n';

const STORAGE_KEY = 'parceltrack_agency_settings_v1';

export const DEFAULT_AGENCY_SETTINGS = {
  id: 1,
  agency_name: 'ParcelTrack Logistics',
  avatar_url: null,
  waybill_prefix: 'PT',
  support_phone: null,
  language: 'en',
  currency: 'XAF',
  primary_branch: 'Akwa Hub • Douala',
  active_cities: ['Bamenda', 'Douala', 'Yaoundé', 'Bafoussam', 'Buea', 'Limbe'],
  enable_cod: true,
  auto_whatsapp_alerts: true,
  updated_at: null,
};

function normalizeSettings(raw) {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_AGENCY_SETTINGS };
  }

  const activeCities =
    Array.isArray(raw.active_cities) && raw.active_cities.length > 0
      ? raw.active_cities.map((c) => String(c).trim()).filter(Boolean)
      : [...DEFAULT_AGENCY_SETTINGS.active_cities];

  return {
    id: raw.id ?? DEFAULT_AGENCY_SETTINGS.id,
    agency_name:
      typeof raw.agency_name === 'string' && raw.agency_name.trim()
        ? raw.agency_name.trim()
        : DEFAULT_AGENCY_SETTINGS.agency_name,
    avatar_url:
      typeof raw.avatar_url === 'string' && raw.avatar_url.trim()
        ? raw.avatar_url.trim()
        : null,
    waybill_prefix:
      typeof raw.waybill_prefix === 'string' && raw.waybill_prefix.trim()
        ? raw.waybill_prefix.trim().toUpperCase()
        : DEFAULT_AGENCY_SETTINGS.waybill_prefix,
    support_phone:
      typeof raw.support_phone === 'string' && raw.support_phone.trim()
        ? raw.support_phone.trim()
        : null,
    language: raw.language === 'fr' ? 'fr' : 'en',
    currency:
      typeof raw.currency === 'string' && raw.currency.trim()
        ? raw.currency.trim().toUpperCase()
        : DEFAULT_AGENCY_SETTINGS.currency,
    primary_branch:
      typeof raw.primary_branch === 'string' && raw.primary_branch.trim()
        ? raw.primary_branch.trim()
        : DEFAULT_AGENCY_SETTINGS.primary_branch,
    active_cities: activeCities,
    enable_cod:
      typeof raw.enable_cod === 'boolean'
        ? raw.enable_cod
        : DEFAULT_AGENCY_SETTINGS.enable_cod,
    auto_whatsapp_alerts:
      typeof raw.auto_whatsapp_alerts === 'boolean'
        ? raw.auto_whatsapp_alerts
        : DEFAULT_AGENCY_SETTINGS.auto_whatsapp_alerts,
    updated_at: raw.updated_at ?? null,
  };
}

function readCachedSettings() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) return { ...DEFAULT_AGENCY_SETTINGS };
    const parsed = JSON.parse(stored);
    return normalizeSettings(parsed);
  } catch {
    return { ...DEFAULT_AGENCY_SETTINGS };
  }
}

function writeCachedSettings(settings) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch (err) {
    console.warn('Unable to cache agency settings to localStorage:', err);
  }
}

const AgencySettingsContext = createContext(null);

export function AgencySettingsProvider({ children }) {
  const [settings, setSettings] = useState(() => readCachedSettings());
  const [isLoading, setIsLoading] = useState(true);
  const [isOfflineFallback, setIsOfflineFallback] = useState(false);

  const refreshSettings = useCallback(async () => {
    setIsLoading(true);
    try {
      const remote = await fetchAgencySettings();
      const normalized = normalizeSettings(remote);
      setSettings(normalized);
      writeCachedSettings(normalized);
      setIsOfflineFallback(false);
      return normalized;
    } catch (err) {
      console.warn('Falling back to cached agency settings:', err?.message || err);
      setIsOfflineFallback(true);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSettings();
  }, [refreshSettings]);

  const setLanguageImmediate = useCallback((nextLang) => {
    const safeLang = nextLang === 'fr' ? 'fr' : 'en';
    setSettings((prev) => {
      const next = { ...prev, language: safeLang };
      writeCachedSettings(next);
      return next;
    });
  }, []);

  const updateSettings = useCallback(async (payload) => {
    try {
      const saved = await updateAgencySettingsApi(payload);
      const normalized = normalizeSettings(saved);
      setSettings(normalized);
      writeCachedSettings(normalized);
      setIsOfflineFallback(false);
      return { data: normalized, savedRemotely: true };
    } catch (err) {
      if (err?.type === 'NETWORK_ERROR') {
        let merged = null;
        setSettings((prev) => {
          merged = normalizeSettings({
            ...prev,
            ...payload,
            updated_at: new Date().toISOString(),
          });
          writeCachedSettings(merged);
          return merged;
        });
        setIsOfflineFallback(true);
        return { data: merged, savedRemotely: false };
      }
      throw err;
    }
  }, []);

  const t = useMemo(() => createTranslator(settings.language), [settings.language]);

  const value = useMemo(
    () => ({
      settings,
      isLoading,
      isOfflineFallback,
      updateSettings,
      refreshSettings,
      setLanguageImmediate,
      t,
    }),
    [
      settings,
      isLoading,
      isOfflineFallback,
      updateSettings,
      refreshSettings,
      setLanguageImmediate,
      t,
    ]
  );

  return (
    <AgencySettingsContext.Provider value={value}>
      {children}
    </AgencySettingsContext.Provider>
  );
}

export function useAgencySettings() {
  const ctx = useContext(AgencySettingsContext);
  if (!ctx) {
    throw new Error('useAgencySettings must be used inside an AgencySettingsProvider');
  }
  return ctx;
}
