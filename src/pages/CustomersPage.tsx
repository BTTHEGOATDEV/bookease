import React, { useMemo, useState } from 'react';
import {
  CalendarPlus,
  Edit3,
  Mail,
  Phone,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { StatusLabel } from '../components/StatusLabel';
import { useBookEase } from '../context/BookEaseContext';
import { Customer } from '../types';
import {
  formatCurrency,
  formatReadableDate,
  formatTimeDisplay,
  getInitials,
} from '../utils/formatters';

export const CustomersPage: React.FC = () => {
  const {
    customers,
    appointments,
    services,
    staff,
    settings,
    addCustomer,
    updateCustomer,
    navigateTo,
  } = useBookEase();

  const [search, setSearch] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);

  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [formError, setFormError] = useState('');

  const customerStatsMap = useMemo(() => {
    const map = new Map<
      string,
      { totalAppointments: number; totalSpent: number; lastDate: string | null }
    >();
    customers.forEach((c) => {
      const cusApts = appointments.filter((a) => a.customerId === c.id);
      const activeApts = cusApts.filter((a) => a.status !== 'cancelled');
      const totalSpent = activeApts.reduce((sum, a) => sum + a.price, 0);
      const sortedDates = cusApts.map((a) => a.date).sort((a, b) => b.localeCompare(a));
      map.set(c.id, {
        totalAppointments: cusApts.length,
        totalSpent,
        lastDate: sortedDates[0] || null,
      });
    });
    return map;
  }, [customers, appointments]);

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q)
    );
  }, [customers, search]);

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === selectedCustomerId) || null,
    [customers, selectedCustomerId]
  );

  const selectedCustomerHistory = useMemo(() => {
    if (!selectedCustomer) return [];
    return appointments
      .filter((a) => a.customerId === selectedCustomer.id)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [appointments, selectedCustomer]);

  const openAddModal = () => {
    setEditingCustomer(null);
    setFormName('');
    setFormEmail('');
    setFormPhone('');
    setFormNotes('');
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (c: Customer) => {
    setEditingCustomer(c);
    setFormName(c.name);
    setFormEmail(c.email);
    setFormPhone(c.phone);
    setFormNotes(c.notes);
    setFormError('');
    setModalOpen(true);
  };

  const handleSaveCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formPhone.trim() || !formEmail.trim()) {
      setFormError('Name, email, and phone number are required.');
      return;
    }

    if (editingCustomer) {
      updateCustomer(editingCustomer.id, {
        name: formName.trim(),
        email: formEmail.trim(),
        phone: formPhone.trim(),
        notes: formNotes.trim(),
      });
    } else {
      const created = addCustomer({
        name: formName.trim(),
        email: formEmail.trim(),
        phone: formPhone.trim(),
        notes: formNotes.trim(),
      });
      setSelectedCustomerId(created.id);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <section className="bg-white border border-slate-200/80 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">Customers</h1>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {customers.length} client profiles with booking &amp; spending records
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-64">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, phone..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/20"
            />
          </div>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>Add Customer</span>
          </button>
        </div>
      </section>

      {/* Customer Directory Grid / Table */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredCustomers.map((cus) => {
          const stats = customerStatsMap.get(cus.id) || {
            totalAppointments: 0,
            totalSpent: 0,
            lastDate: null,
          };
          return (
            <div
              key={cus.id}
              onClick={() => setSelectedCustomerId(cus.id)}
              className="bg-white border border-slate-200/80 hover:border-[#C4B5FD] rounded-2xl p-5 transition-colors cursor-pointer flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-11 w-11 rounded-full bg-[#EDE9FE] text-[#5B21B6] font-bold text-sm flex items-center justify-center shrink-0">
                    {getInitials(cus.name)}
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-sm font-bold text-[#0F172A] truncate">{cus.name}</h2>
                    <p className="text-xs text-slate-500 truncate">{cus.email}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openEditModal(cus);
                  }}
                  className="p-1.5 rounded-lg text-slate-400 hover:bg-[#F5F3FF] hover:text-[#6D28D9]"
                  aria-label={`Edit ${cus.name}`}
                >
                  <Edit3 className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-1.5 text-xs text-slate-600">
                <p className="flex items-center gap-2 tabular-nums">
                  <Phone className="h-3.5 w-3.5 text-slate-400" />
                  {cus.phone}
                </p>
                <p className="text-slate-500 line-clamp-2 min-h-[2rem]">
                  {cus.notes || 'No client notes recorded.'}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <div>
                  <span className="text-slate-400">Appointments</span>
                  <p className="font-semibold text-[#0F172A] tabular-nums">
                    {stats.totalAppointments}
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-slate-400">Total Spending</span>
                  <p className="font-mono font-semibold text-[#6D28D9] tabular-nums">
                    {formatCurrency(stats.totalSpent, settings.currencySymbol)}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Customer Profile Slide-Over */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-40 flex justify-end">
          <div
            className="fixed inset-0 bg-[#0F172A]/35 backdrop-blur-[1px]"
            onClick={() => setSelectedCustomerId(null)}
          />
          <aside className="relative z-50 w-full max-w-lg bg-white h-full border-l border-slate-200 shadow-2xl flex flex-col">
            <div className="px-6 py-4 border-b border-slate-100 bg-[#FAF9FF] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-[#EDE9FE] text-[#5B21B6] font-bold text-sm flex items-center justify-center">
                  {getInitials(selectedCustomer.name)}
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#0F172A]">{selectedCustomer.name}</h2>
                  <p className="text-xs text-slate-500">Customer Profile &amp; History</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomerId(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-white hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Contact & Totals */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-200/80 p-3.5">
                  <p className="text-[11px] text-slate-400">Total Appointments</p>
                  <p className="text-xl font-bold text-[#0F172A] tabular-nums mt-0.5">
                    {customerStatsMap.get(selectedCustomer.id)?.totalAppointments ?? 0}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200/80 p-3.5">
                  <p className="text-[11px] text-slate-400">Total Spending</p>
                  <p className="text-xl font-bold font-mono text-[#6D28D9] tabular-nums mt-0.5">
                    {formatCurrency(
                      customerStatsMap.get(selectedCustomer.id)?.totalSpent ?? 0,
                      settings.currencySymbol
                    )}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200/80 p-4 space-y-2 text-xs text-slate-600">
                <p className="flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5 text-slate-400" />
                  {selectedCustomer.email}
                </p>
                <p className="flex items-center gap-2 tabular-nums">
                  <Phone className="h-3.5 w-3.5 text-slate-400" />
                  {selectedCustomer.phone}
                </p>
                <div className="pt-2 border-t border-slate-100">
                  <p className="font-semibold text-slate-500 mb-1">Client Notes</p>
                  <p className="text-slate-700 leading-relaxed">
                    {selectedCustomer.notes || 'No notes recorded.'}
                  </p>
                </div>
              </div>

              {/* Booking History */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold text-[#0F172A]">Booking History</h3>
                  <button
                    type="button"
                    onClick={() => {
                      const cid = selectedCustomer.id;
                      setSelectedCustomerId(null);
                      navigateTo('new-booking', { customerId: cid });
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6D28D9] hover:underline"
                  >
                    <CalendarPlus className="h-3.5 w-3.5" />
                    New booking
                  </button>
                </div>

                {selectedCustomerHistory.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center border border-dashed border-slate-200 rounded-xl">
                    No appointments recorded yet.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {selectedCustomerHistory.map((apt) => {
                      const srv = services.find((s) => s.id === apt.serviceId);
                      const stf = staff.find((s) => s.id === apt.staffId);
                      return (
                        <div
                          key={apt.id}
                          className="rounded-xl border border-slate-200/80 p-3.5 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#0F172A] truncate">
                              {srv?.name}
                            </p>
                            <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                              {formatReadableDate(apt.date)} · {formatTimeDisplay(apt.startTime)} ·{' '}
                              {stf?.name}
                            </p>
                          </div>
                          <div className="text-right shrink-0 space-y-1">
                            <p className="text-xs font-mono font-semibold text-[#0F172A] tabular-nums">
                              {formatCurrency(apt.price, settings.currencySymbol)}
                            </p>
                            <StatusLabel status={apt.status} compact />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="p-5 border-t border-slate-100 bg-[#FAF9FF] flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => openEditModal(selectedCustomer)}
                className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
              >
                Edit Profile
              </button>
              <button
                type="button"
                onClick={() => {
                  const cid = selectedCustomer.id;
                  setSelectedCustomerId(null);
                  navigateTo('new-booking', { customerId: cid });
                }}
                className="px-4 py-2.5 rounded-xl bg-[#6D28D9] text-white text-xs font-semibold hover:bg-[#5B21B6]"
              >
                Book Appointment
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Add / Edit Customer Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/40 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-[#FAF9FF] flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0F172A]">
                {editingCustomer ? 'Edit Customer' : 'Add New Customer'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveCustomer} className="p-6 space-y-4">
              {formError && (
                <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                  {formError}
                </p>
              )}
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  value={formPhone}
                  onChange={(e) => setFormPhone(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Notes</label>
                <textarea
                  rows={3}
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl resize-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-xl"
                >
                  {editingCustomer ? 'Save Changes' : 'Create Customer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
