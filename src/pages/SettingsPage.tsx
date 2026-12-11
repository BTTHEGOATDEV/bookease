import React, { useEffect, useState } from 'react';
import { RotateCcw, Save } from 'lucide-react';
import { useBookEase } from '../context/BookEaseContext';
import { INITIAL_SETTINGS } from '../data/seedData';
import { BusinessSettings } from '../types';

const CURRENCY_OPTIONS: Array<{ code: BusinessSettings['currencyCode']; symbol: string; label: string }> = [
  { code: 'NGN', symbol: '₦', label: 'Nigerian Naira (₦)' },
  { code: 'USD', symbol: '$', label: 'US Dollar ($)' },
  { code: 'GBP', symbol: '£', label: 'British Pound (£)' },
  { code: 'EUR', symbol: '€', label: 'Euro (€)' },
];

export const SettingsPage: React.FC = () => {
  const { settings, updateSettings, requestConfirm, pushToast } = useBookEase();
  const [draft, setDraft] = useState<BusinessSettings>(settings);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const handleHourChange = (
    idx: number,
    field: 'enabled' | 'open' | 'close',
    value: boolean | string
  ) => {
    setDraft((prev) => ({
      ...prev,
      openingHours: prev.openingHours.map((item, i) =>
        i === idx ? { ...item, [field]: value } : item
      ),
    }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.businessName.trim() || !draft.email.trim()) {
      pushToast({
        type: 'error',
        title: 'Missing required fields',
        description: 'Business name and contact email cannot be empty.',
      });
      return;
    }
    updateSettings(draft);
  };

  return (
    <form onSubmit={handleSave} className="max-w-4xl space-y-6">
      <div className="bg-white border border-slate-200/80 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">Studio Settings</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure business profile, opening hours, booking rules, and currency
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              requestConfirm({
                title: 'Reset Settings?',
                description: 'Restore studio configuration back to default BookEase Lagos values?',
                confirmLabel: 'Reset Defaults',
                tone: 'danger',
                onConfirm: () => {
                  setDraft(INITIAL_SETTINGS);
                  updateSettings(INITIAL_SETTINGS);
                },
              })
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-xs font-semibold transition-colors"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Save Settings</span>
          </button>
        </div>
      </div>

      {/* Business Contact Details */}
      <section className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#0F172A]">Business Information</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Business Name *
            </label>
            <input
              type="text"
              value={draft.businessName}
              onChange={(e) => setDraft({ ...draft, businessName: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Location / Tagline
            </label>
            <input
              type="text"
              value={draft.tagline}
              onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Contact Email *
            </label>
            <input
              type="email"
              value={draft.email}
              onChange={(e) => setDraft({ ...draft, email: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Contact Phone
            </label>
            <input
              type="tel"
              value={draft.phone}
              onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl tabular-nums"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Studio Address
            </label>
            <input
              type="text"
              value={draft.address}
              onChange={(e) => setDraft({ ...draft, address: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl"
            />
          </div>
        </div>
      </section>

      {/* Currency & Appointment Duration Settings */}
      <section className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-5">
        <h2 className="text-base font-semibold text-[#0F172A]">
          Scheduling &amp; Currency Preferences
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Currency
            </label>
            <select
              value={draft.currencyCode}
              onChange={(e) => {
                const chosen = CURRENCY_OPTIONS.find((c) => c.code === e.target.value);
                if (chosen) {
                  setDraft({
                    ...draft,
                    currencyCode: chosen.code,
                    currencySymbol: chosen.symbol,
                  });
                }
              }}
              className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-xl"
            >
              {CURRENCY_OPTIONS.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Time Slot Interval
            </label>
            <select
              value={draft.slotInterval}
              onChange={(e) =>
                setDraft({ ...draft, slotInterval: Number(e.target.value) as 15 | 30 | 60 })
              }
              className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-xl tabular-nums"
            >
              <option value={15}>Every 15 mins</option>
              <option value={30}>Every 30 mins</option>
              <option value={60}>Every 60 mins</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Default Duration (min)
            </label>
            <input
              type="number"
              min={15}
              max={180}
              step={15}
              value={draft.defaultDuration}
              onChange={(e) =>
                setDraft({ ...draft, defaultDuration: Number(e.target.value) || 60 })
              }
              className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-xl tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Buffer Between Bookings
            </label>
            <input
              type="number"
              min={0}
              max={60}
              step={5}
              value={draft.bufferMinutes}
              onChange={(e) =>
                setDraft({ ...draft, bufferMinutes: Number(e.target.value) || 0 })
              }
              className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-xl tabular-nums"
            />
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.autoConfirmBookings}
              onChange={(e) =>
                setDraft({ ...draft, autoConfirmBookings: e.target.checked })
              }
              className="mt-0.5 accent-[#6D28D9]"
            />
            <span>
              <strong className="block text-[#0F172A]">Auto-confirm bookings</strong>
              New reservations start as Confirmed instead of Pending.
            </span>
          </label>

          <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.preventDoubleBooking}
              onChange={(e) =>
                setDraft({ ...draft, preventDoubleBooking: e.target.checked })
              }
              className="mt-0.5 accent-[#6D28D9]"
            />
            <span>
              <strong className="block text-[#0F172A]">Conflict protection</strong>
              Block overlapping bookings for the same staff specialist.
            </span>
          </label>

          <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.allowSameDayBooking}
              onChange={(e) =>
                setDraft({ ...draft, allowSameDayBooking: e.target.checked })
              }
              className="mt-0.5 accent-[#6D28D9]"
            />
            <span>
              <strong className="block text-[#0F172A]">Same-day bookings</strong>
              Allow clients to book open slots for today.
            </span>
          </label>
        </div>
      </section>

      {/* Opening Hours */}
      <section className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#0F172A]">Studio Opening Hours</h2>
        <div className="divide-y divide-slate-100">
          {draft.openingHours.map((row, idx) => (
            <div
              key={row.day}
              className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <label className="flex items-center gap-3 text-sm font-medium text-[#0F172A] w-36 cursor-pointer">
                <input
                  type="checkbox"
                  checked={row.enabled}
                  onChange={(e) => handleHourChange(idx, 'enabled', e.target.checked)}
                  className="accent-[#6D28D9]"
                />
                <span>{row.day}</span>
              </label>

              {row.enabled ? (
                <div className="flex items-center gap-2 text-xs">
                  <input
                    type="time"
                    value={row.open}
                    onChange={(e) => handleHourChange(idx, 'open', e.target.value)}
                    className="px-3 py-1.5 border border-slate-200 rounded-xl tabular-nums"
                  />
                  <span className="text-slate-400">to</span>
                  <input
                    type="time"
                    value={row.close}
                    onChange={(e) => handleHourChange(idx, 'close', e.target.value)}
                    className="px-3 py-1.5 border border-slate-200 rounded-xl tabular-nums"
                  />
                </div>
              ) : (
                <span className="text-xs font-medium text-slate-400">Closed</span>
              )}
            </div>
          ))}
        </div>
      </section>
    </form>
  );
};
