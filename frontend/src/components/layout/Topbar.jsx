import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Bell, MapPin, Menu, Search, ChevronDown } from 'lucide-react';
import { useAgencySettings } from '../../context/AgencySettingsContext';

export default function Topbar({ onToggleSidebar }) {
  const location = useLocation();
  const { settings, t } = useAgencySettings();

  const getPageMeta = () => {
    const path = location.pathname;
    if (path === '/') {
      return {
        title: t('topbar.dashboardTitle'),
        subtitle: t('topbar.dashboardSubtitle'),
      };
    }
    if (path === '/parcels') {
      return {
        title: t('topbar.parcelsTitle'),
        subtitle: t('topbar.parcelsSubtitle'),
      };
    }
    if (path === '/manifests') {
      return {
        title: t('topbar.manifestsTitle'),
        subtitle: t('topbar.manifestsSubtitle'),
      };
    }
    if (path === '/reconciliation') {
      return {
        title: t('topbar.reconciliationTitle'),
        subtitle: t('topbar.reconciliationSubtitle'),
      };
    }
    if (path === '/parcels/new') {
      return {
        title: t('topbar.registerTitle'),
        subtitle: t('topbar.registerSubtitle'),
      };
    }
    if (path.startsWith('/parcels/')) {
      return {
        title: t('topbar.detailsTitle'),
        subtitle: t('topbar.detailsSubtitle'),
      };
    }
    if (path === '/settings') {
      return {
        title: t('topbar.settingsTitle'),
        subtitle: t('topbar.settingsSubtitle'),
      };
    }
    if (path === '/support') {
      return {
        title: t('topbar.supportTitle'),
        subtitle: t('topbar.supportSubtitle'),
      };
    }
    return {
      title: t('topbar.defaultTitle'),
      subtitle: t('topbar.defaultSubtitle'),
    };
  };

  const { title, subtitle } = getPageMeta();

  // Split "Akwa Hub • Douala" gracefully for compact mobile + desktop display
  const branchParts = String(settings.primary_branch || 'Akwa Hub • Douala')
    .split('•')
    .map((p) => p.trim())
    .filter(Boolean);
  const primaryHubLabel = branchParts[0] || settings.primary_branch;
  const secondaryCityLabel = branchParts.length > 1 ? branchParts.slice(1).join(' • ') : null;

  return (
    <header className="fixed top-0 left-0 lg:left-60 right-0 h-16 bg-white/90 backdrop-blur-md border-b border-slate-200 z-30 flex items-center justify-between px-4 sm:px-6 shadow-[0_1px_4px_rgba(15,23,42,0.03)] transition-all">
      {/* Left: Mobile Toggle & Page Title Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 lg:hidden focus:outline-none"
          aria-label="Toggle navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 truncate">
          <span className="font-display font-bold text-sm sm:text-base text-[#0F172A] truncate">
            {title}
          </span>
          <span className="text-slate-300 hidden sm:inline">/</span>
          <span className="text-xs text-slate-500 truncate hidden sm:inline">
            {subtitle}
          </span>
        </div>
      </div>

      {/* Right: Search, Notifications & Dynamic Hub Selector */}
      <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
        {/* Visual Search Bar */}
        <div className="relative hidden md:block w-56 lg:w-64">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="text"
            placeholder={t('topbar.searchPlaceholder')}
            className="w-full h-9 pl-9 pr-3 rounded-lg bg-slate-50 text-xs font-mono text-slate-900 placeholder:font-sans placeholder:text-slate-400 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:bg-white transition-all"
            readOnly
          />
        </div>

        {/* Language Indicator Badge */}
        <Link
          to="/settings"
          className="hidden sm:inline-flex items-center justify-center px-2 py-1 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-100 font-mono text-[11px] font-semibold uppercase hover:bg-indigo-100 transition-colors"
          title={t('settings.languageLabel')}
        >
          {settings.language}
        </Link>

        {/* Notifications Icon (Visual Only) */}
        <button
          type="button"
          className="relative p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          aria-label="Notifications"
          title="Notifications"
        >
          <Bell className="w-5 h-5" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-indigo-600 ring-2 ring-white" />
        </button>

        {/* Active Hub Chip (Dynamically bound to AgencySettings) */}
        <Link
          to="/settings"
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-slate-50 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 text-xs text-slate-800 font-semibold shadow-2xs transition-colors max-w-[220px]"
          title={settings.primary_branch}
        >
          <MapPin className="w-3.5 h-3.5 text-indigo-600 flex-shrink-0" />
          <span className="truncate">{primaryHubLabel}</span>
          {secondaryCityLabel && (
            <span className="text-[10px] text-slate-500 font-normal hidden lg:inline truncate">
              ({secondaryCityLabel})
            </span>
          )}
          <ChevronDown className="w-3 h-3 text-slate-400 flex-shrink-0" />
        </Link>
      </div>
    </header>
  );
}
