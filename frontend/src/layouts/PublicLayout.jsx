import React from 'react';
import { Outlet, Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import BrandLogo from '../components/common/BrandLogo';
import { useAgencySettings } from '../context/AgencySettingsContext';

export default function PublicLayout() {
  const { settings, t } = useAgencySettings();

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col font-sans">
      {/* Standalone Public Navigation Header */}
      <header className="h-16 border-b border-slate-200 bg-white/95 backdrop-blur-md px-4 sm:px-8 flex items-center justify-between sticky top-0 z-50 shadow-2xs">
        <div className="flex items-center gap-3 min-w-0">
          <Link to="/track" className="group min-w-0">
            <BrandLogo
              theme="light"
              agencyName={settings.agency_name}
              avatarUrl={settings.avatar_url}
            />
          </Link>
        </div>

        {/* Public Navigation Links */}
        <div className="flex items-center gap-3 sm:gap-6 flex-shrink-0">
          <nav className="hidden sm:flex items-center gap-4 text-xs font-semibold text-slate-500">
            <Link to="/track" className="text-indigo-600 hover:text-indigo-500 transition-colors">
              {t('nav.trackParcel')}
            </Link>
          </nav>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-indigo-50 text-xs font-semibold text-slate-800 hover:text-indigo-700 transition-colors border border-slate-200 hover:border-indigo-200"
          >
            <span>Agency Portal</span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
          </Link>
        </div>
      </header>

      {/* Main Public Tracking Body */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-4xl w-full mx-auto flex flex-col justify-center">
        <Outlet />
      </main>

      {/* Public Footer */}
      <footer className="border-t border-slate-200 py-4 px-6 text-center text-xs text-slate-500 bg-white">
        ParcelTrack &bull; Powered by Nexora Solutions
      </footer>
    </div>
  );
}
