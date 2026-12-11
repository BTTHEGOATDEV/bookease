import React, { createContext, useCallback, useContext, useState } from 'react';
import {
  INITIAL_APPOINTMENTS,
  INITIAL_CUSTOMERS,
  INITIAL_PAYMENTS,
  INITIAL_SERVICES,
  INITIAL_SETTINGS,
  INITIAL_STAFF,
  TODAY_ISO,
} from '../data/seedData';
import {
  Appointment,
  AppointmentStatus,
  BookingPrefill,
  BusinessSettings,
  Customer,
  PageId,
  PaymentMethod,
  PaymentRecord,
  PaymentStatus,
  ServiceItem,
  StaffAvailabilityStatus,
  StaffMember,
  ToastMessage,
} from '../types';
import { checkStaffConflict } from '../utils/scheduling';

interface ConfirmState {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  tone: 'danger' | 'primary';
  onConfirm: () => void;
}

interface BookEaseContextValue {
  activePage: PageId;
  navigateTo: (page: PageId, prefill?: BookingPrefill) => void;
  bookingPrefill: BookingPrefill | null;
  clearBookingPrefill: () => void;

  appointments: Appointment[];
  customers: Customer[];
  services: ServiceItem[];
  staff: StaffMember[];
  payments: PaymentRecord[];
  settings: BusinessSettings;

  // Appointment actions
  createAppointment: (
    data: Omit<Appointment, 'id' | 'referenceCode' | 'createdAt'>,
    paymentMethod?: PaymentMethod
  ) => { ok: boolean; appointment?: Appointment; error?: string };
  updateAppointment: (
    id: string,
    updates: Partial<Omit<Appointment, 'id' | 'referenceCode' | 'createdAt'>>
  ) => { ok: boolean; error?: string };
  updateAppointmentStatus: (id: string, status: AppointmentStatus) => void;

  // Customer actions
  addCustomer: (data: Omit<Customer, 'id' | 'createdAt'>) => Customer;
  updateCustomer: (id: string, updates: Partial<Omit<Customer, 'id' | 'createdAt'>>) => void;

  // Service actions
  addService: (data: Omit<ServiceItem, 'id'>) => ServiceItem;
  updateService: (id: string, updates: Partial<Omit<ServiceItem, 'id'>>) => void;
  toggleServiceAvailability: (id: string) => void;

  // Staff actions
  addStaffMember: (data: Omit<StaffMember, 'id'>) => StaffMember;
  updateStaffMember: (id: string, updates: Partial<Omit<StaffMember, 'id'>>) => void;
  updateStaffAvailability: (id: string, availability: StaffAvailabilityStatus) => void;

  // Payment actions
  updatePaymentStatus: (id: string, status: PaymentStatus) => void;
  addPaymentRecord: (data: Omit<PaymentRecord, 'id' | 'reference'>) => PaymentRecord;

  // Settings actions
  updateSettings: (updates: Partial<BusinessSettings>) => void;

  // Quick appointment modal state
  appointmentModalState: {
    open: boolean;
    mode: 'create' | 'edit';
    appointment?: Appointment;
    prefill?: BookingPrefill;
  };
  openCreateAppointmentModal: (prefill?: BookingPrefill) => void;
  openEditAppointmentModal: (appointment: Appointment) => void;
  closeAppointmentModal: () => void;

  // Toast & Confirm dialog
  toasts: ToastMessage[];
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  confirmDialog: ConfirmState;
  requestConfirm: (opts: Omit<ConfirmState, 'open'>) => void;
  closeConfirm: () => void;
}

const BookEaseContext = createContext<BookEaseContextValue | null>(null);

export const BookEaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activePage, setActivePage] = useState<PageId>('calendar');
  const [bookingPrefill, setBookingPrefill] = useState<BookingPrefill | null>(null);

  const [appointments, setAppointments] = useState<Appointment[]>(INITIAL_APPOINTMENTS);
  const [customers, setCustomers] = useState<Customer[]>(INITIAL_CUSTOMERS);
  const [services, setServices] = useState<ServiceItem[]>(INITIAL_SERVICES);
  const [staff, setStaff] = useState<StaffMember[]>(INITIAL_STAFF);
  const [payments, setPayments] = useState<PaymentRecord[]>(INITIAL_PAYMENTS);
  const [settings, setSettings] = useState<BusinessSettings>(INITIAL_SETTINGS);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [appointmentModalState, setAppointmentModalState] = useState<{
    open: boolean;
    mode: 'create' | 'edit';
    appointment?: Appointment;
    prefill?: BookingPrefill;
  }>({ open: false, mode: 'create' });

  const [confirmDialog, setConfirmDialog] = useState<ConfirmState>({
    open: false,
    title: '',
    description: '',
    confirmLabel: 'Confirm',
    tone: 'primary',
    onConfirm: () => {},
  });

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { ...toast, id }]);
      setTimeout(() => {
        dismissToast(id);
      }, 4200);
    },
    [dismissToast]
  );

  const navigateTo = useCallback((page: PageId, prefill?: BookingPrefill) => {
    if (prefill) {
      setBookingPrefill(prefill);
    }
    setActivePage(page);
  }, []);

  const clearBookingPrefill = useCallback(() => {
    setBookingPrefill(null);
  }, []);

  const requestConfirm = useCallback((opts: Omit<ConfirmState, 'open'>) => {
    setConfirmDialog({ ...opts, open: true });
  }, []);

  const closeConfirm = useCallback(() => {
    setConfirmDialog((prev) => ({ ...prev, open: false }));
  }, []);

  const openCreateAppointmentModal = useCallback((prefill?: BookingPrefill) => {
    setAppointmentModalState({ open: true, mode: 'create', prefill });
  }, []);

  const openEditAppointmentModal = useCallback((appointment: Appointment) => {
    setAppointmentModalState({ open: true, mode: 'edit', appointment });
  }, []);

  const closeAppointmentModal = useCallback(() => {
    setAppointmentModalState((prev) => ({ ...prev, open: false }));
  }, []);

  const createAppointment = useCallback(
    (
      data: Omit<Appointment, 'id' | 'referenceCode' | 'createdAt'>,
      paymentMethod: PaymentMethod = 'Card'
    ) => {
      if (settings.preventDoubleBooking && data.status !== 'cancelled') {
        const conflict = checkStaffConflict(
          appointments,
          data.staffId,
          data.date,
          data.startTime,
          data.duration
        );
        if (conflict.hasConflict) {
          return {
            ok: false,
            error: conflict.reason || 'Selected staff member already has an overlapping booking.',
          };
        }
      }

      const id = `apt-${Date.now()}`;
      const refNum = 2420 + appointments.length;
      const newApt: Appointment = {
        ...data,
        id,
        referenceCode: `BK-${refNum}`,
        createdAt: TODAY_ISO,
      };

      setAppointments((prev) => [newApt, ...prev]);

      const service = services.find((s) => s.id === data.serviceId);
      const newPayment: PaymentRecord = {
        id: `pay-${Date.now()}`,
        appointmentId: id,
        customerId: data.customerId,
        serviceName: service?.name || 'Appointment Service',
        amount: data.price,
        method: paymentMethod,
        date: data.date,
        status: data.status === 'completed' ? 'Paid' : 'Pending',
        reference: `TRX-${89500 + payments.length}`,
      };
      setPayments((prev) => [newPayment, ...prev]);

      return { ok: true, appointment: newApt };
    },
    [appointments, payments.length, services, settings.preventDoubleBooking]
  );

  const updateAppointment = useCallback(
    (
      id: string,
      updates: Partial<Omit<Appointment, 'id' | 'referenceCode' | 'createdAt'>>
    ) => {
      const existing = appointments.find((a) => a.id === id);
      if (!existing) return { ok: false, error: 'Appointment not found' };

      const merged = { ...existing, ...updates };
      if (settings.preventDoubleBooking && merged.status !== 'cancelled') {
        const conflict = checkStaffConflict(
          appointments,
          merged.staffId,
          merged.date,
          merged.startTime,
          merged.duration,
          id
        );
        if (conflict.hasConflict) {
          return {
            ok: false,
            error: conflict.reason || 'Time slot conflicts with another booking for this specialist.',
          };
        }
      }

      setAppointments((prev) => prev.map((a) => (a.id === id ? merged : a)));
      return { ok: true };
    },
    [appointments, settings.preventDoubleBooking]
  );

  const updateAppointmentStatus = useCallback(
    (id: string, status: AppointmentStatus) => {
      setAppointments((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
      if (status === 'completed') {
        setPayments((prev) =>
          prev.map((p) => (p.appointmentId === id && p.status === 'Pending' ? { ...p, status: 'Paid' } : p))
        );
      } else if (status === 'cancelled') {
        setPayments((prev) =>
          prev.map((p) => (p.appointmentId === id && p.status === 'Paid' ? { ...p, status: 'Refunded' } : p))
        );
      }
      pushToast({
        type: 'success',
        title: `Appointment marked as ${status}`,
      });
    },
    [pushToast]
  );

  const addCustomer = useCallback(
    (data: Omit<Customer, 'id' | 'createdAt'>) => {
      const newCustomer: Customer = {
        ...data,
        id: `cus-${Date.now()}`,
        createdAt: TODAY_ISO,
      };
      setCustomers((prev) => [newCustomer, ...prev]);
      pushToast({ type: 'success', title: 'Customer added', description: newCustomer.name });
      return newCustomer;
    },
    [pushToast]
  );

  const updateCustomer = useCallback(
    (id: string, updates: Partial<Omit<Customer, 'id' | 'createdAt'>>) => {
      setCustomers((prev) => prev.map((c) => (c.id === id ? { ...c, ...updates } : c)));
      pushToast({ type: 'success', title: 'Customer profile updated' });
    },
    [pushToast]
  );

  const addService = useCallback(
    (data: Omit<ServiceItem, 'id'>) => {
      const newService: ServiceItem = {
        ...data,
        id: `srv-${Date.now()}`,
      };
      setServices((prev) => [newService, ...prev]);
      pushToast({ type: 'success', title: 'Service created', description: newService.name });
      return newService;
    },
    [pushToast]
  );

  const updateService = useCallback(
    (id: string, updates: Partial<Omit<ServiceItem, 'id'>>) => {
      setServices((prev) => prev.map((s) => (s.id === id ? { ...s, ...updates } : s)));
      pushToast({ type: 'success', title: 'Service updated' });
    },
    [pushToast]
  );

  const toggleServiceAvailability = useCallback(
    (id: string) => {
      setServices((prev) =>
        prev.map((s) => (s.id === id ? { ...s, available: !s.available } : s))
      );
      pushToast({ type: 'info', title: 'Service availability updated' });
    },
    [pushToast]
  );

  const addStaffMember = useCallback(
    (data: Omit<StaffMember, 'id'>) => {
      const newStaff: StaffMember = {
        ...data,
        id: `stf-${Date.now()}`,
      };
      setStaff((prev) => [...prev, newStaff]);
      pushToast({ type: 'success', title: 'Staff member added', description: newStaff.name });
      return newStaff;
    },
    [pushToast]
  );

  const updateStaffMember = useCallback(
    (id: string, updates: Partial<Omit<StaffMember, 'id'>>) => {
      setStaff((prev) => prev.map((s) => (s.id === id ? { ...s, ...updates } : s)));
      pushToast({ type: 'success', title: 'Staff profile updated' });
    },
    [pushToast]
  );

  const updateStaffAvailability = useCallback(
    (id: string, availability: StaffAvailabilityStatus) => {
      setStaff((prev) => prev.map((s) => (s.id === id ? { ...s, availability } : s)));
      pushToast({ type: 'info', title: `Availability set to ${availability}` });
    },
    [pushToast]
  );

  const updatePaymentStatus = useCallback(
    (id: string, status: PaymentStatus) => {
      setPayments((prev) => prev.map((p) => (p.id === id ? { ...p, status } : p)));
      pushToast({ type: 'success', title: `Payment marked ${status}` });
    },
    [pushToast]
  );

  const addPaymentRecord = useCallback(
    (data: Omit<PaymentRecord, 'id' | 'reference'>) => {
      const record: PaymentRecord = {
        ...data,
        id: `pay-${Date.now()}`,
        reference: `TRX-${89500 + payments.length}`,
      };
      setPayments((prev) => [record, ...prev]);
      pushToast({ type: 'success', title: 'Payment recorded' });
      return record;
    },
    [payments.length, pushToast]
  );

  const updateSettings = useCallback(
    (updates: Partial<BusinessSettings>) => {
      setSettings((prev) => ({ ...prev, ...updates }));
      pushToast({ type: 'success', title: 'Settings saved' });
    },
    [pushToast]
  );

  return (
    <BookEaseContext.Provider
      value={{
        activePage,
        navigateTo,
        bookingPrefill,
        clearBookingPrefill,
        appointments,
        customers,
        services,
        staff,
        payments,
        settings,
        createAppointment,
        updateAppointment,
        updateAppointmentStatus,
        addCustomer,
        updateCustomer,
        addService,
        updateService,
        toggleServiceAvailability,
        addStaffMember,
        updateStaffMember,
        updateStaffAvailability,
        updatePaymentStatus,
        addPaymentRecord,
        updateSettings,
        appointmentModalState,
        openCreateAppointmentModal,
        openEditAppointmentModal,
        closeAppointmentModal,
        toasts,
        pushToast,
        dismissToast,
        confirmDialog,
        requestConfirm,
        closeConfirm,
      }}
    >
      {children}
    </BookEaseContext.Provider>
  );
};

export function useBookEase() {
  const ctx = useContext(BookEaseContext);
  if (!ctx) throw new Error('useBookEase must be used inside BookEaseProvider');
  return ctx;
}
