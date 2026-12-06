import React, { useState } from 'react';
import {
  Award,
  Database,
  FileBarChart2,
  FileCheck2,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Scale,
  ScrollText,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { useDatabase } from '../../context/DatabaseContext';
import { BarangaySeal } from '../common/BarangaySeal';
import { PrivacyNoticeModal } from '../common/PrivacyNoticeModal';

export type NavModuleId =
  | 'dashboard'
  | 'residents'
  | 'households'
  | 'certificates'
  | 'blotter'
  | 'officials'
  | 'reports'
  | 'audit'
  | 'schema';

interface NavItem {
  id: NavModuleId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  adminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'residents', label: 'Residents', icon: Users },
  { id: 'households', label: 'Households', icon: Home },
  { id: 'certificates', label: 'Certificates', icon: FileCheck2 },
  { id: 'blotter', label: 'Blotter / KP', icon: Scale },
  { id: 'officials', label: 'Officials', icon: Award },
  { id: 'reports', label: 'Reports', icon: FileBarChart2 },
  { id: 'audit', label: 'Audit Log', icon: ScrollText, adminOnly: true },
  { id: 'schema', label: 'DB Schema', icon: Database, adminOnly: true },
];

interface AppLayoutProps {
  activeModule: NavModuleId;
  onSelectModule: (id: NavModuleId) => void;
  children: React.ReactNode;
}

export const AppLayout: React.FC<AppLayoutProps> = ({
  activeModule,
  onSelectModule,
  children,
}) => {
  const { currentUser, logout } = useDatabase();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);

  const visibleNav = NAV_ITEMS.filter(
    (item) => !item.adminOnly || currentUser?.role === 'admin'
  );

  const currentNav = NAV_ITEMS.find((n) => n.id === activeModule);

  const handleSelect = (id: NavModuleId) => {
    onSelectModule(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F3FAF5] flex">
      {/* Desktop Light Green Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-[#E3F4E9] text-emerald-950 border-r border-emerald-200">
        <div className="flex items-center gap-3 px-5 py-4 border-b border-emerald-200">
          <BarangaySeal size={42} />
          <div className="min-w-0">
            <div className="text-sm font-bold text-emerald-950 truncate">Barangay Lias</div>
            <div className="text-xs text-emerald-800 truncate">Marilao, Bulacan</div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Primary Sidebar">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const isActive = activeModule === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'text-emerald-900 hover:bg-emerald-200/70 hover:text-emerald-950'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-emerald-200 text-xs text-emerald-900 space-y-2">
          <button
            type="button"
            onClick={() => setPrivacyOpen(true)}
            className="flex items-center gap-2 text-emerald-900 hover:text-emerald-950 transition-colors"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            <span>RA 10173 Privacy Notice</span>
          </button>
        </div>
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-xs bg-[#E3F4E9] text-emerald-950 border-r border-emerald-200 flex flex-col z-50">
            <div className="flex items-center justify-between px-4 py-4 border-b border-emerald-200">
              <div className="flex items-center gap-2.5">
                <BarangaySeal size={36} />
                <div>
                  <div className="text-sm font-bold text-emerald-950">Barangay Lias</div>
                  <div className="text-xs text-emerald-800">Marilao, Bulacan</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="text-emerald-800 hover:text-emerald-950 p-1"
                aria-label="Close navigation"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
              {visibleNav.map((item) => {
                const Icon = item.icon;
                const isActive = activeModule === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-emerald-700 text-white shadow-xs'
                        : 'text-emerald-900 hover:bg-emerald-200/70 hover:text-emerald-950'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-emerald-200 text-xs">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setPrivacyOpen(true);
                }}
                className="flex items-center gap-2 text-emerald-900 hover:text-emerald-950"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                <span>RA 10173 Privacy Notice</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="no-print sticky top-0 z-20 bg-white/95 backdrop-blur-xs border-b border-emerald-200 px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-emerald-800 hover:text-emerald-950 rounded-md"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-emerald-700/80 hidden sm:inline whitespace-nowrap">
                Barangay Lias
              </span>
              <span className="text-emerald-300 hidden sm:inline">/</span>
              <span className="font-semibold text-slate-900 truncate">
                {currentNav?.label ?? 'Dashboard'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="hidden sm:block text-right">
              <div className="text-sm font-medium text-slate-900 whitespace-nowrap">
                {currentUser?.full_name}
              </div>
              <div className="text-xs text-slate-500 whitespace-nowrap">
                {currentUser?.position_title} ·{' '}
                {currentUser?.role === 'admin' ? 'Admin Access' : 'Staff Access'}
              </div>
            </div>
            <button
              type="button"
              onClick={logout}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-md hover:bg-emerald-100 transition-colors whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>

        <footer className="no-print px-6 py-3.5 border-t border-emerald-200 bg-white text-xs text-slate-600 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>
            Barangay Lias Information System · Marilao, Bulacan · Dummy Sample Records Only
          </span>
          <button
            type="button"
            onClick={() => setPrivacyOpen(true)}
            className="text-emerald-800 hover:text-emerald-950 underline"
          >
            Data Privacy Act (RA 10173) Notice
          </button>
        </footer>
      </div>

      <PrivacyNoticeModal isOpen={privacyOpen} onClose={() => setPrivacyOpen(false)} />
    </div>
  );
};
