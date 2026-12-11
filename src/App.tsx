import React from 'react';
import { AppointmentModal } from './components/AppointmentModal';
import { ConfirmDialog } from './components/ConfirmDialog';
import { Layout } from './components/Layout';
import { ToastContainer } from './components/ToastContainer';
import { BookEaseProvider, useBookEase } from './context/BookEaseContext';
import { AppointmentsPage } from './pages/AppointmentsPage';
import { CalendarPage } from './pages/CalendarPage';
import { CustomersPage } from './pages/CustomersPage';
import { DashboardPage } from './pages/DashboardPage';
import { NewBookingPage } from './pages/NewBookingPage';
import { PaymentsPage } from './pages/PaymentsPage';
import { ReportsPage } from './pages/ReportsPage';
import { ServicesPage } from './pages/ServicesPage';
import { SettingsPage } from './pages/SettingsPage';
import { StaffPage } from './pages/StaffPage';

const PageRouter: React.FC = () => {
  const { activePage } = useBookEase();

  switch (activePage) {
    case 'calendar':
      return <CalendarPage />;
    case 'dashboard':
      return <DashboardPage />;
    case 'appointments':
      return <AppointmentsPage />;
    case 'new-booking':
      return <NewBookingPage />;
    case 'customers':
      return <CustomersPage />;
    case 'services':
      return <ServicesPage />;
    case 'staff':
      return <StaffPage />;
    case 'payments':
      return <PaymentsPage />;
    case 'reports':
      return <ReportsPage />;
    case 'settings':
      return <SettingsPage />;
    default:
      return <CalendarPage />;
  }
};

export default function App() {
  return (
    <BookEaseProvider>
      <Layout>
        <PageRouter />
      </Layout>
      <AppointmentModal />
      <ConfirmDialog />
      <ToastContainer />
    </BookEaseProvider>
  );
}
