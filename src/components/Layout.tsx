import React, { useState } from 'react';
import {
  BarChart3,
  Briefcase,
  Calendar,
  CalendarPlus,
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  Menu,
  Plus,
  Settings,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useBookEase } from '../context/BookEaseContext';
import { PageId } from '../types';

interface NavItem {
  id: PageId;
  label: string;
  icon: React.FC<{ className?: string }>;
  section: 'scheduling' | 'operations' | 'insights';
}

const NAV_ITEMS: NavItem[] = [
  { id: 'calendar', label: 'Calendar', icon: Calendar, section: 'scheduling' },
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, section: 'scheduling' },
  { id: 'appointments', label: 'Appointments', icon: ClipboardList, section: 'scheduling' },
  { id: 'new-booking', label: 'New Booking', icon: CalendarPlus, section: 'scheduling' },
  { id: 'customers', label: 'Customers', icon: Users, section: 'operations' },
  { id: 'services', label: 'Services', icon: Briefcase, section: 'operations' },
  { id: 'staff', label: 'Staff', icon: UserCheck, section: 'operations' },
  { id: 'payments', label: 'Payments', icon: CreditCard, section: 'insights' },
  { id: 'reports', label: 'Reports', icon: BarChart3, section: 'insights' },
  { id: 'settings', label: 'Settings', icon: Settings, section: 'insights' },
];

const PAGE_TITLES: Record<PageId, { title: string; subtitle: string }> = {
  calendar: {
    title: 'Schedule Calendar',
    subtitle: 'Manage daily specialist timelines, availability, and live bookings.',
  },
  dashboard: {
    title: 'Overview Dashboard',
    subtitle: 'Daily appointment summary, revenue pace, and specialist readiness.',
  },
  appointments: {
    title: 'Appointments Ledger',
    subtitle: 'Search, reschedule, complete, or manage all client bookings.',
  },
  'new-booking': {
    title: 'New Booking',
    subtitle: 'Reserve an available slot with automatic conflict verification.',
  },
  customers: {
    title: 'Customers Directory',
    subtitle: 'Client profiles, visit history, spending totals, and notes.',
  },
  services: {
    title: 'Services Catalog',
    subtitle: 'Treatments, consultations, durations, pricing, and assigned specialists.',
  },
  staff: {
    title: 'Staff & Specialists',
    subtitle: 'Team profiles, working hours, availability, and upcoming schedules.',
  },
  payments: {
    title: 'Payments & Transactions',
    subtitle: 'Track card, bank transfer, and cash settlements.',
  },
  reports: {
    title: 'Analytics & Reports',
    subtitle: 'Booking trends, service demand, completion rates, and revenue.',
  },
  settings: {
    title: 'Studio Settings',
    subtitle: 'Business details, opening hours, booking rules, and currency.',
  },
};

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { activePage, navigateTo, settings, appointments } = useBookEase();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const pageMeta = PAGE_TITLES[activePage];
  const todayISO = new Date().toISOString().slice(0, 10);
  const todayCount = appointments.filter(
    (a) => a.date === todayISO && a.status !== 'cancelled'
  ).length;

  const renderNavSection = (section: NavItem['section'], heading: string) => (
    <div key={section} className="space-y-1">
      <p className="px-3 pb-1 text-[11px] font-medium text-slate-400 tracking-wide">
        {heading}
      </p>
      {NAV_ITEMS.filter((item) => item.section === section).map((item) => {
        const Icon = item.icon;
        const isActive = activePage === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              navigateTo(item.id);
              setMobileMenuOpen(false);
            }}
            className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
              isActive
                ? 'bg-[#EDE9FE] text-[#4C1D95]'
                : 'text-slate-600 hover:bg-[#F5F3FF] hover:text-[#0F172A]'
            }`}
          >
            <span className="flex items-center gap-3 min-w-0">
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  isActive ? 'text-[#6D28D9]' : 'text-slate-400'
                }`}
              />
              <span className="truncate">{item.label}</span>
            </span>
            {item.id === 'calendar' && (
              <span className="text-[11px] font-mono tabular-nums text-[#6D28D9] font-medium">
                {todayCount}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200/80">
      {/* Brand mark */}
      <div className="px-5 h-16 flex items-center justify-between border-b border-slate-100 shrink-0">
        <button
          type="button"
          onClick={() => {
            navigateTo('calendar');
            setMobileMenuOpen(false);
          }}
          className="flex items-center gap-2.5 text-left"
        >
          <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-[#6D28D9] to-[#4F46E5] flex items-center justify-center text-white shadow-sm">
            <Calendar className="h-4 w-4" />
          </div>
          <span className="text-lg font-bold tracking-tight text-[#0F172A] font-display">
            BookEase
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6" aria-label="Primary Navigation">
        {renderNavSection('scheduling', 'Scheduling')}
        {renderNavSection('operations', 'Directory')}
        {renderNavSection('insights', 'Finance & Setup')}
      </nav>

      {/* Studio context footer */}
      <div className="p-4 border-t border-slate-100 bg-[#FAF9FE]">
        <p className="text-xs font-semibold text-[#0F172A] truncate">
          {settings.businessName}
        </p>
        <p className="text-[11px] text-slate-500 truncate mt-0.5">{settings.tagline}</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F7F8FC] text-[#0F172A]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[248px] shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#0F172A]/40 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-[82vw] h-full z-50">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-sm border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden rounded-xl p-2 text-slate-600 hover:bg-slate-100 transition-colors"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span>BookEase</span>
                <span aria-hidden="true">/</span>
                <span className="text-slate-600 font-medium truncate">{pageMeta.title}</span>
              </div>
              <p className="hidden sm:block text-xs text-slate-500 truncate mt-0.5">
                {pageMeta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigateTo('new-booking')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 shadow-xs"
            >
              <Plus className="h-4 w-4" />
              <span>New Booking</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
