import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  Bus,
  LayoutDashboard,
  Package,
  PackagePlus,
  Radar,
  Settings,
  LifeBuoy,
  Wallet,
  X,
} from 'lucide-react';
import BrandLogo from '../common/BrandLogo';
import { useAgencySettings } from '../../context/AgencySettingsContext';

function getInitials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'AA';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export default function Sidebar({ isOpen, onClose }) {
  const { settings, t } = useAgencySettings();

  const navLinkClass = ({ isActive }) =>
    `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
      isActive
        ? 'bg-indigo-600 text-white font-semibold shadow-sm'
        : 'text-slate-300 hover:text-white hover:bg-slate-800/75'
    }`;

  const footerLinkClass = ({ isActive }) =>
    `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
      isActive
        ? 'bg-indigo-600 text-white font-semibold shadow-sm'
        : 'text-slate-300 hover:text-white hover:bg-slate-800/75'
    }`;

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-40 lg:hidden transition-opacity"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Sidebar Aside */}
      <aside
        className={`fixed top-0 bottom-0 left-0 w-60 bg-[#0B1120] border-r border-slate-800 z-50 flex flex-col justify-between shadow-lg transition-transform duration-200 ease-in-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col min-h-0">
          {/* Brand Header */}
          <div className="h-16 px-4 flex items-center justify-between gap-2 border-b border-slate-800">
            <Link to="/" onClick={onClose} className="min-w-0 flex-1">
              <BrandLogo
                theme="dark"
                agencyName={settings.agency_name}
                avatarUrl={settings.avatar_url}
              />
            </Link>
            <button
              type="button"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 lg:hidden transition-colors flex-shrink-0"
              onClick={onClose}
              aria-label="Close sidebar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Section: Operations */}
          <div className="px-4 pt-5 pb-2">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              {t('nav.operations')}
            </span>
          </div>

          <nav className="flex flex-col gap-1 px-3" aria-label="Agency Navigation">
            <NavLink to="/" end className={navLinkClass} onClick={onClose}>
              <LayoutDashboard className="w-4 h-4 flex-shrink-0" />
              <span>{t('nav.dashboard')}</span>
            </NavLink>

            <NavLink to="/parcels" end className={navLinkClass} onClick={onClose}>
              <Package className="w-4 h-4 flex-shrink-0" />
              <span>{t('nav.parcels')}</span>
            </NavLink>

            <NavLink to="/manifests" className={navLinkClass} onClick={onClose}>
              <Bus className="w-4 h-4 flex-shrink-0" />
              <span>{t('nav.manifests')}</span>
            </NavLink>

            <NavLink to="/parcels/new" className={navLinkClass} onClick={onClose}>
              <PackagePlus className="w-4 h-4 flex-shrink-0" />
              <span>{t('nav.registerParcel')}</span>
            </NavLink>

            <NavLink to="/reconciliation" className={navLinkClass} onClick={onClose}>
              <Wallet className="w-4 h-4 flex-shrink-0" />
              <span>{t('nav.reconciliation')}</span>
            </NavLink>

            <NavLink to="/track" className={navLinkClass} onClick={onClose}>
              {({ isActive }) => (
                <>
                  <Radar
                    className={`w-4 h-4 flex-shrink-0 ${
                      isActive ? 'text-white' : 'text-[#38BDF8]'
                    }`}
                  />
                  <span>{t('nav.trackParcel')}</span>
                </>
              )}
            </NavLink>
          </nav>
        </div>

        {/* Bottom Section: Settings, Support & Administrator Profile */}
        <div className="p-3 border-t border-slate-800 space-y-3">
          <nav className="flex flex-col gap-1" aria-label="Workspace & Support Navigation">
            <NavLink to="/settings" className={footerLinkClass} onClick={onClose}>
              <Settings className="w-4 h-4 flex-shrink-0" />
              <span>{t('nav.settings')}</span>
            </NavLink>

            <NavLink to="/support" className={footerLinkClass} onClick={onClose}>
              <LifeBuoy className="w-4 h-4 flex-shrink-0" />
              <span>{t('nav.helpSupport')}</span>
            </NavLink>
          </nav>

          {/* Agency Operator Identity Card (links directly to /settings) */}
          <Link
            to="/settings"
            onClick={onClose}
            className="flex items-center gap-3 p-2.5 rounded-lg bg-[#0F172A] border border-slate-800 hover:border-indigo-500/60 hover:bg-slate-900 transition-all group"
            title={t('nav.settings')}
          >
            <div className="relative flex-shrink-0">
              {settings.avatar_url ? (
                <img
                  src={settings.avatar_url}
                  alt={settings.agency_name}
                  className="w-8 h-8 rounded-full object-cover ring-1 ring-slate-700"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#4F46E5] to-[#38BDF8] text-white flex items-center justify-center font-display font-bold text-xs shadow-xs">
                  {getInitials(settings.agency_name)}
                </div>
              )}
              <span
                className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[#0F172A]"
                title="Online Desk"
              />
            </div>
            <div className="flex flex-col min-w-0 flex-1">
              <span className="text-xs font-semibold text-white group-hover:text-sky-300 transition-colors truncate leading-tight">
                {t('nav.agencyAdmin')}
              </span>
              <span
                className="text-[11px] text-slate-400 truncate mt-0.5"
                title={settings.primary_branch}
              >
                {settings.primary_branch}
              </span>
            </div>
          </Link>
        </div>
      </aside>
    </>
  );
}
