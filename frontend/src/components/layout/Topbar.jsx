import React from 'react';
import { useLocation } from 'react-router-dom';
import { Bell, MapPin, Menu, Search, ChevronDown } from 'lucide-react';

export default function Topbar({ onToggleSidebar }) {
  const location = useLocation();

  // Dynamic breadcrumb mapping
  const getPageMeta = () => {
    const path = location.pathname;
    if (path === '/') {
      return {
        title: 'Dashboard',
        subtitle: 'Monitor and manage your parcel operations.',
      };
    }
    if (path === '/parcels') {
      return {
        title: 'Parcels Management',
        subtitle: 'Consignment manifest across all inter-city hubs.',
      };
    }
    if (path === '/parcels/new') {
      return {
        title: 'Register Parcel',
        subtitle: 'Consignment intake and waybill issuance desk.',
      };
    }
    if (path.startsWith('/parcels/')) {
      return {
        title: 'Parcel Details',
        subtitle: 'Real-time custody tracking and lifecycle milestone progression.',
      };
    }
    return {
      title: 'Agency Operations',
      subtitle: 'Central inter-city transport logistics portal.',
    };
  };

  const { title, subtitle } = getPageMeta();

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

      {/* Right: Search, Notifications & Hub Selector */}
      <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
        {/* Visual Search Bar */}
        <div className="relative hidden md:block w-56 lg:w-64">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="text"
            placeholder="Search tracking ID..."
            className="w-full h-9 pl-9 pr-3 rounded-lg bg-slate-50 text-xs font-mono text-slate-900 placeholder:font-sans placeholder:text-slate-400 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:bg-white transition-all"
            readOnly
          />
        </div>

        {/* Notifications Icon (Visual Only) */}
        <button
          type="button"
          className="relative p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          aria-label="Notifications"
          title="Notifications (Visual only)"
        >
          <Bell className="w-5 h-5" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-indigo-600 ring-2 ring-white" />
        </button>

        {/* Active Hub Chip (Demo Static) */}
        <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-slate-50 border border-slate-200 text-xs text-slate-800 font-semibold shadow-2xs">
          <MapPin className="w-3.5 h-3.5 text-indigo-600 flex-shrink-0" />
          <span className="hidden xs:inline">Akwa Hub</span>
          <span className="text-[10px] text-slate-500 font-normal hidden lg:inline">
            (Douala)
          </span>
          <ChevronDown className="w-3 h-3 text-slate-400" />
        </div>
      </div>
    </header>
  );
}
