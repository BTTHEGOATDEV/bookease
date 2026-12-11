import React, { useMemo, useState } from 'react';
import { CalendarPlus, Clock, Edit3, Plus, Search, X } from 'lucide-react';
import { StaffAvatar } from '../components/StaffAvatar';
import { useBookEase } from '../context/BookEaseContext';
import { ServiceCategory, ServiceItem } from '../types';
import { formatCurrency } from '../utils/formatters';

const CATEGORIES: Array<'All' | ServiceCategory> = [
  'All',
  'Beauty & Skin',
  'Hair & Styling',
  'Wellness & Therapy',
  'Grooming',
  'Business & Advisory',
];

export const ServicesPage: React.FC = () => {
  const {
    services,
    staff,
    settings,
    addService,
    updateService,
    toggleServiceAvailability,
    navigateTo,
  } = useBookEase();

  const [selectedCategory, setSelectedCategory] = useState<'All' | ServiceCategory>('All');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<ServiceItem | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ServiceCategory>('Beauty & Skin');
  const [duration, setDuration] = useState(60);
  const [price, setPrice] = useState(25000);
  const [assignedStaffIds, setAssignedStaffIds] = useState<string[]>([]);
  const [available, setAvailable] = useState(true);
  const [formError, setFormError] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return services.filter((srv) => {
      if (selectedCategory !== 'All' && srv.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        srv.name.toLowerCase().includes(q) ||
        srv.description.toLowerCase().includes(q) ||
        srv.category.toLowerCase().includes(q)
      );
    });
  }, [services, selectedCategory, search]);

  const openAdd = () => {
    setEditingService(null);
    setName('');
    setDescription('');
    setCategory('Beauty & Skin');
    setDuration(60);
    setPrice(25000);
    setAssignedStaffIds(staff[0] ? [staff[0].id] : []);
    setAvailable(true);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (srv: ServiceItem) => {
    setEditingService(srv);
    setName(srv.name);
    setDescription(srv.description);
    setCategory(srv.category);
    setDuration(srv.duration);
    setPrice(srv.price);
    setAssignedStaffIds(srv.assignedStaffIds);
    setAvailable(srv.available);
    setFormError('');
    setModalOpen(true);
  };

  const toggleStaffCheckbox = (id: string) => {
    setAssignedStaffIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !description.trim()) {
      setFormError('Service name and description are required.');
      return;
    }
    if (assignedStaffIds.length === 0) {
      setFormError('Assign at least one specialist to this service.');
      return;
    }

    if (editingService) {
      updateService(editingService.id, {
        name: name.trim(),
        description: description.trim(),
        category,
        duration,
        price,
        assignedStaffIds,
        available,
      });
    } else {
      addService({
        name: name.trim(),
        description: description.trim(),
        category,
        duration,
        price,
        assignedStaffIds,
        available,
      });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Header & Category Tabs */}
      <section className="bg-white border border-slate-200/80 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-[#0F172A]">Services</h1>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {services.filter((s) => s.available).length} active services across 5 categories
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-full sm:w-56">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search services..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
              />
            </div>
            <button
              type="button"
              onClick={openAdd}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>Add Service</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                selectedCategory === cat
                  ? 'bg-[#EDE9FE] text-[#4C1D95]'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* Service Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((srv) => {
          const assignedMembers = staff.filter((s) => srv.assignedStaffIds.includes(s.id));
          return (
            <article
              key={srv.id}
              className={`bg-white border rounded-2xl p-5 flex flex-col justify-between gap-4 transition-colors ${
                srv.available ? 'border-slate-200/80' : 'border-slate-200/60 opacity-75 bg-slate-50/50'
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#6D28D9]">{srv.category}</p>
                    <h2 className="text-base font-bold text-[#0F172A] mt-0.5">{srv.name}</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => openEdit(srv)}
                    className="p-1.5 rounded-lg text-slate-400 hover:bg-[#F5F3FF] hover:text-[#6D28D9] shrink-0"
                    aria-label={`Edit ${srv.name}`}
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                  {srv.description}
                </p>
              </div>

              <div className="space-y-3 pt-3 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 tabular-nums">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    <span>{srv.duration} min</span>
                  </div>
                  <p className="text-base font-bold font-mono tabular-nums text-[#0F172A]">
                    {formatCurrency(srv.price, settings.currencySymbol)}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center -space-x-2">
                    {assignedMembers.map((member) => (
                      <StaffAvatar
                        key={member.id}
                        src={member.avatar}
                        name={member.name}
                        size="xs"
                        className="ring-2 ring-white"
                      />
                    ))}
                    <span className="pl-3 text-[11px] text-slate-500 truncate max-w-[140px]">
                      {assignedMembers.map((m) => m.name.split(' ')[0]).join(', ')}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleServiceAvailability(srv.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                        srv.available
                          ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                      }`}
                    >
                      {srv.available ? 'Active' : 'Paused'}
                    </button>
                    {srv.available && (
                      <button
                        type="button"
                        onClick={() => navigateTo('new-booking', { serviceId: srv.id })}
                        title="Book this service"
                        className="p-1.5 rounded-lg bg-[#EDE9FE] text-[#5B21B6] hover:bg-[#DDD6FE] transition-colors"
                      >
                        <CalendarPlus className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Add / Edit Service Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/40 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-[#FAF9FF] flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0F172A]">
                {editingService ? 'Edit Service' : 'Add Service'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
              {formError && (
                <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                  {formError}
                </p>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Service Name *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ServiceCategory)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                >
                  {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Description *
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Duration (minutes)
                  </label>
                  <input
                    type="number"
                    min={15}
                    step={15}
                    value={duration}
                    onChange={(e) => setDuration(Number(e.target.value) || 30)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Price ({settings.currencySymbol})
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    value={price}
                    onChange={(e) => setPrice(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-2">
                  Assigned Specialists *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {staff.map((st) => {
                    const checked = assignedStaffIds.includes(st.id);
                    return (
                      <label
                        key={st.id}
                        className={`flex items-center gap-2.5 p-2 rounded-xl border text-xs cursor-pointer transition-colors ${
                          checked
                            ? 'bg-[#F5F3FF] border-[#C4B5FD] text-[#0F172A]'
                            : 'bg-white border-slate-200 text-slate-600'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleStaffCheckbox(st.id)}
                          className="accent-[#6D28D9]"
                        />
                        <span className="truncate font-medium">{st.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 pt-1">
                <input
                  type="checkbox"
                  checked={available}
                  onChange={(e) => setAvailable(e.target.checked)}
                  className="accent-[#6D28D9]"
                />
                Available for online &amp; studio bookings
              </label>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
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
                  {editingService ? 'Save Service' : 'Create Service'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
