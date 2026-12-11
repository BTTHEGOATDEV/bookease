import React from 'react';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { useBookEase } from '../context/BookEaseContext';

export const ConfirmDialog: React.FC = () => {
  const { confirmDialog, closeConfirm } = useBookEase();

  if (!confirmDialog.open) return null;

  const isDanger = confirmDialog.tone === 'danger';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/40 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-xl p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                isDanger ? 'bg-rose-50 text-rose-600' : 'bg-[#EDE9FE] text-[#6D28D9]'
              }`}
            >
              {isDanger ? <AlertTriangle className="h-5 w-5" /> : <CheckCircle2 className="h-5 w-5" />}
            </div>
            <div>
              <h3 id="confirm-dialog-title" className="text-base font-semibold text-[#0F172A]">
                {confirmDialog.title}
              </h3>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                {confirmDialog.description}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeConfirm}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
            aria-label="Close dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={closeConfirm}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            Keep as is
          </button>
          <button
            type="button"
            onClick={() => {
              confirmDialog.onConfirm();
              closeConfirm();
            }}
            className={`px-4 py-2 text-sm font-medium text-white rounded-xl transition-colors whitespace-nowrap shrink-0 ${
              isDanger
                ? 'bg-rose-600 hover:bg-rose-700'
                : 'bg-[#6D28D9] hover:bg-[#5B21B6]'
            }`}
          >
            {confirmDialog.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
