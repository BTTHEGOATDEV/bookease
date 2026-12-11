export type PageId =
  | 'calendar'
  | 'dashboard'
  | 'appointments'
  | 'new-booking'
  | 'customers'
  | 'services'
  | 'staff'
  | 'payments'
  | 'reports'
  | 'settings';

export type AppointmentStatus = 'confirmed' | 'pending' | 'completed' | 'cancelled';

export type PaymentMethod = 'Card' | 'Bank Transfer' | 'Cash';
export type PaymentStatus = 'Paid' | 'Pending' | 'Refunded';

export type ServiceCategory =
  | 'Beauty & Skin'
  | 'Hair & Styling'
  | 'Wellness & Therapy'
  | 'Grooming'
  | 'Business & Advisory';

export type StaffAvailabilityStatus = 'Available' | 'Busy' | 'On Leave';

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  notes: string;
  createdAt: string;
  preferredStaffId?: string;
}

export interface ServiceItem {
  id: string;
  name: string;
  description: string;
  category: ServiceCategory;
  duration: number; // minutes
  price: number; // in base currency (NGN)
  assignedStaffIds: string[];
  available: boolean;
}

export interface StaffMember {
  id: string;
  name: string;
  role: string;
  email: string;
  phone: string;
  avatar: string;
  bio: string;
  workingHoursStart: string; // "09:00"
  workingHoursEnd: string;   // "18:00"
  workingDays: number[];     // 0=Sun..6=Sat
  availability: StaffAvailabilityStatus;
  assignedServiceIds: string[];
  accentColor: 'lavender' | 'blue' | 'indigo' | 'teal' | 'violet' | 'slate';
}

export interface Appointment {
  id: string;
  referenceCode: string;
  customerId: string;
  serviceId: string;
  staffId: string;
  date: string;      // YYYY-MM-DD
  startTime: string; // HH:mm (24h)
  duration: number;  // minutes
  price: number;
  status: AppointmentStatus;
  notes: string;
  createdAt: string;
}

export interface PaymentRecord {
  id: string;
  appointmentId: string;
  customerId: string;
  serviceName: string;
  amount: number;
  method: PaymentMethod;
  date: string; // YYYY-MM-DD
  status: PaymentStatus;
  reference: string;
}

export interface DayHours {
  day: string;
  enabled: boolean;
  open: string;
  close: string;
}

export interface BusinessSettings {
  businessName: string;
  tagline: string;
  email: string;
  phone: string;
  address: string;
  currencyCode: 'NGN' | 'USD' | 'GBP' | 'EUR';
  currencySymbol: string;
  slotInterval: 15 | 30 | 60;
  defaultDuration: number;
  bufferMinutes: number;
  autoConfirmBookings: boolean;
  preventDoubleBooking: boolean;
  allowSameDayBooking: boolean;
  openingHours: DayHours[];
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}

export interface BookingPrefill {
  date?: string;
  startTime?: string;
  staffId?: string;
  serviceId?: string;
  customerId?: string;
}
