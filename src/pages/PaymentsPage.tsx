import React, { useMemo, useState } from 'react';
import {
  Banknote,
  CheckCircle2,
  CreditCard,
  Landmark,
  Plus,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { useBookEase } from '../context/BookEaseContext';
import { TODAY_ISO } from '../data/seedData';
import { PaymentMethod, PaymentStatus } from '../types';
import { formatCurrency, formatReadableDate } from '../utils/formatters';

export const PaymentsPage: React.FC = () => {
  const {
    payments,
    customers,
    appointments,
    settings,
    updatePaymentStatus,
    addPaymentRecord,
    requestConfirm,
  } = useBookEase();

  const [search, setSearch] = useState('');
  const [methodFilter, setMethodFilter] = useState<'all' | PaymentMethod>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | PaymentStatus>('all');
  const [modalOpen, setModalOpen] = useState(false);

  const [newCustomerId, setNewCustomerId] = useState(customers[0]?.id || '');
  const [newServiceName, setNewServiceName] = useState('Signature Hydra-Glow Facial');
  const [newAmount, setNewAmount] = useState(35000);
  const [newMethod, setNewMethod] = useState<PaymentMethod>('Card');
  const [newDate, setNewDate] = useState(TODAY_ISO);

  const totals = useMemo(() => {
    const paid = payments
      .filter((p) => p.status === 'Paid')
      .reduce((s, p) => s + p.amount, 0);
    const pending = payments
      .filter((p) => p.status === 'Pending')
      .reduce((s, p) => s + p.amount, 0);
    const refunded = payments
      .filter((p) => p.status === 'Refunded')
      .reduce((s, p) => s + p.amount, 0);
    return { paid, pending, refunded, count: payments.length };
  }, [payments]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments.filter((p) => {
      if (methodFilter !== 'all' && p.method !== methodFilter) return false;
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (!q) return true;
      const cus = customers.find((c) => c.id === p.customerId);
      return (
        p.reference.toLowerCase().includes(q) ||
        p.serviceName.toLowerCase().includes(q) ||
        (cus?.name.toLowerCase().includes(q) ?? false)
      );
    });
  }, [payments, customers, search, methodFilter, statusFilter]);

  const renderMethodIcon = (method: PaymentMethod) => {
    if (method === 'Card') return <CreditCard className="h-3.5 w-3.5 text-[#6D28D9]" />;
    if (method === 'Bank Transfer') return <Landmark className="h-3.5 w-3.5 text-[#1D4ED8]" />;
    return <Banknote className="h-3.5 w-3.5 text-emerald-600" />;
  };

  const handleRecordPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustomerId || !newServiceName.trim() || newAmount <= 0) return;
    addPaymentRecord({
      appointmentId: appointments[0]?.id || 'manual',
      customerId: newCustomerId,
      serviceName: newServiceName.trim(),
      amount: newAmount,
      method: newMethod,
      date: newDate,
      status: 'Paid',
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4">
          <p className="text-xs font-medium text-slate-500">Total Collected</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] mt-1">
            {formatCurrency(totals.paid, settings.currencySymbol)}
          </p>
          <p className="text-[11px] text-emerald-700 mt-0.5">Settled transactions</p>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4">
          <p className="text-xs font-medium text-slate-500">Pending Settlements</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#1D4ED8] mt-1">
            {formatCurrency(totals.pending, settings.currencySymbol)}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">Awaiting confirmation</p>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4">
          <p className="text-xs font-medium text-slate-500">Refunded</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-600 mt-1">
            {formatCurrency(totals.refunded, settings.currencySymbol)}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">Cancelled bookings</p>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4">
          <p className="text-xs font-medium text-slate-500">Transactions</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#6D28D9] mt-1">
            {totals.count}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">Card, Transfer &amp; Cash</p>
        </div>
      </section>

      {/* Filter Bar & Table */}
      <section className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-lg font-bold text-[#0F172A]">Payment Records</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Simulated payment methods across studio bookings
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-full sm:w-56">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search customer or ref..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
              />
            </div>

            <select
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value as 'all' | PaymentMethod)}
              aria-label="Filter by payment method"
              className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-xl text-slate-700"
            >
              <option value="all">All Methods</option>
              <option value="Card">Card</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Cash">Cash</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | PaymentStatus)}
              aria-label="Filter by payment status"
              className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-xl text-slate-700"
            >
              <option value="all">All Statuses</option>
              <option value="Paid">Paid</option>
              <option value="Pending">Pending</option>
              <option value="Refunded">Refunded</option>
            </select>

            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Record Payment</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-[#FAF9FF] text-[11px] font-semibold text-slate-500">
                <th className="py-3.5 px-5">Reference</th>
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-4">Appointment</th>
                <th className="py-3.5 px-4">Method</th>
                <th className="py-3.5 px-4">Date</th>
                <th className="py-3.5 px-4 text-right">Amount</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((pay) => {
                const cus = customers.find((c) => c.id === pay.customerId);
                const apt = appointments.find((a) => a.id === pay.appointmentId);

                return (
                  <tr key={pay.id} className="hover:bg-[#FAF9FF] transition-colors">
                    <td className="py-3.5 px-5 font-mono text-xs font-medium text-[#6D28D9] tabular-nums">
                      {pay.reference}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-[#0F172A]">
                      {cus?.name || 'Client'}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="text-xs font-medium text-slate-700">{pay.serviceName}</p>
                      {apt && (
                        <p className="text-[11px] font-mono text-slate-400">{apt.referenceCode}</p>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center gap-1.5 text-xs text-slate-700">
                        {renderMethodIcon(pay.method)}
                        <span>{pay.method}</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {formatReadableDate(pay.date)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs font-bold text-[#0F172A] tabular-nums">
                      {formatCurrency(pay.amount, settings.currencySymbol)}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`text-xs font-semibold ${
                          pay.status === 'Paid'
                            ? 'text-emerald-700'
                            : pay.status === 'Pending'
                            ? 'text-[#1D4ED8]'
                            : 'text-slate-500'
                        }`}
                      >
                        {pay.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      {pay.status === 'Pending' && (
                        <button
                          type="button"
                          onClick={() => updatePaymentStatus(pay.id, 'Paid')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-medium"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Mark Paid
                        </button>
                      )}
                      {pay.status === 'Paid' && (
                        <button
                          type="button"
                          onClick={() =>
                            requestConfirm({
                              title: 'Refund Payment?',
                              description: `Mark transaction ${pay.reference} (${formatCurrency(
                                pay.amount,
                                settings.currencySymbol
                              )}) as refunded?`,
                              confirmLabel: 'Issue Refund',
                              tone: 'danger',
                              onConfirm: () => updatePaymentStatus(pay.id, 'Refunded'),
                            })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-slate-500 hover:bg-slate-100 text-xs font-medium"
                        >
                          <RotateCcw className="h-3 w-3" />
                          Refund
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Record Payment Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/40 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-[#FAF9FF] flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0F172A]">Record Payment</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleRecordPayment} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Customer</label>
                <select
                  value={newCustomerId}
                  onChange={(e) => setNewCustomerId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                >
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Service / Description
                </label>
                <input
                  type="text"
                  value={newServiceName}
                  onChange={(e) => setNewServiceName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Amount ({settings.currencySymbol})
                  </label>
                  <input
                    type="number"
                    min={500}
                    step={500}
                    value={newAmount}
                    onChange={(e) => setNewAmount(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Method</label>
                  <select
                    value={newMethod}
                    onChange={(e) => setNewMethod(e.target.value as PaymentMethod)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                  >
                    <option value="Card">Card</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Cash">Cash</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Date</label>
                <input
                  type="date"
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl tabular-nums"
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
                  Save Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
