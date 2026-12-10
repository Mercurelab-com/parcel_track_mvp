import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  PackagePlus,
  Radar,
  LifeBuoy,
  X,
} from 'lucide-react';
import BrandLogo from '../common/BrandLogo';

export default function Sidebar({ isOpen, onClose }) {
  const navLinkClass = ({ isActive }) =>
    `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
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
        <div className="flex flex-col">
          {/* Brand Header */}
          <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800">
            <BrandLogo theme="dark" />
            <button
              type="button"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 lg:hidden transition-colors"
              onClick={onClose}
              aria-label="Close sidebar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Section: Operations */}
          <div className="px-4 pt-5 pb-2">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Operations
            </span>
          </div>

          <nav className="flex flex-col gap-1 px-3" aria-label="Agency Navigation">
            <NavLink to="/" end className={navLinkClass} onClick={onClose}>
              <LayoutDashboard className="w-4 h-4 flex-shrink-0" />
              <span>Dashboard</span>
            </NavLink>

            <NavLink to="/parcels" end className={navLinkClass} onClick={onClose}>
              <Package className="w-4 h-4 flex-shrink-0" />
              <span>Parcels</span>
            </NavLink>

            <NavLink to="/parcels/new" className={navLinkClass} onClick={onClose}>
              <PackagePlus className="w-4 h-4 flex-shrink-0" />
              <span>Register Parcel</span>
            </NavLink>

            <NavLink to="/track" className={navLinkClass} onClick={onClose}>
              {({ isActive }) => (
                <>
                  <Radar
                    className={`w-4 h-4 flex-shrink-0 ${
                      isActive ? 'text-white' : 'text-[#38BDF8]'
                    }`}
                  />
                  <span>Track Parcel</span>
                </>
              )}
            </NavLink>
          </nav>
        </div>

        {/* Bottom Section: Support & Administrator Profile */}
        <div className="p-3 border-t border-slate-800 space-y-3">
          <nav aria-label="Support Navigation">
            <a
              href="#help"
              onClick={(e) => e.preventDefault()}
              className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-slate-400 hover:text-white hover:bg-slate-800/75 transition-colors"
            >
              <LifeBuoy className="w-4 h-4" />
              <span>Help &amp; Support</span>
            </a>
          </nav>

          {/* Agency Operator Identity Card */}
          <div className="flex items-center gap-3 p-2.5 rounded-lg bg-[#0F172A] border border-slate-800">
            <div className="relative flex-shrink-0">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#4F46E5] to-[#38BDF8] text-white flex items-center justify-center font-display font-bold text-xs shadow-xs">
                AA
              </div>
              <span
                className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[#0F172A]"
                title="Online Desk"
              />
            </div>
            <div className="flex flex-col min-w-0 flex-1">
              <span className="text-xs font-semibold text-white truncate leading-tight">
                Agency Administrator
              </span>
              <span className="text-[11px] text-slate-400 truncate mt-0.5">
                Akwa Hub • Douala
              </span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
