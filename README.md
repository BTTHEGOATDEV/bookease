# BookEase — Appointment & Booking Management System

BookEase is a modern, calendar-first appointment and booking management web application designed with a calm soft-lavender, light-blue, and crisp-white visual language.

## Features

- **Interactive Schedule Calendar (Centrepiece)**:
  - **Day View**: Multi-specialist timeline columns showing working hours, open 30-minute booking slots, and colour-coded appointment blocks.
  - **Week View**: 7-day schedule grid with overlap-aware appointment cards and click-to-book empty slots.
  - **Month View**: Monthly overview with quick day switching and direct booking actions.
  - **Side Rail**: Interactive mini-month navigator, live staff availability roster with specialist filtering, and an appointment detail slide-over drawer.
- **Dashboard**: Summary metrics for today's appointments, upcoming bookings, completions, cancellations, total customers, today's revenue (`₦`), a 7-day appointment trend chart, recent bookings, and staff availability.
- **Appointments Ledger**: Searchable, filterable table with status tabs, date/staff filters, and quick actions to create, edit, reschedule, complete, or cancel bookings.
- **New Booking Studio**: Clean booking workflow with inline customer creation, specialist eligibility filtering, live conflict prevention, available time slot selection, and a booking confirmation summary.
- **Customers**: Client directory with contact details, notes, total appointments, total spending (`₦`), and full booking history drawers.
- **Services**: Categorised service catalog (Beauty & Skin, Hair & Styling, Wellness & Therapy, Grooming, Business & Advisory) with staff assignments, pricing, duration, and active/paused toggles.
- **Staff**: Specialist profiles with studio photography, working hours, availability selectors, and individual upcoming schedules.
- **Payments**: Simulated transaction tracking for Card, Bank Transfer, and Cash payments with status updates and payment recording.
- **Reports**: Booking & revenue trends, most popular services, completion and cancellation rates, and staff performance leaderboards.
- **Settings**: Business contact details, opening hours, scheduling intervals, conflict protection toggles, and currency configuration (defaulting to Nigerian Naira `₦`).

## Technologies

- **React 19** + **TypeScript**
- **Vite**
- **Tailwind CSS v4**
- **Lucide React** icons

## Setup Instructions

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the development server:
   ```bash
   npm run dev
   ```

3. Build for production:
   ```bash
   npm run build
   ```
