'use server';

import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { normalizeSlug } from './helpers';
import { AppointmentScheduleTable } from '@/components/AppointmentScheduleTable';

export default async function SchedulingPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/dashboard');
  }

  const baseSlug = normalizeSlug(user.slug || user.name || user.companyName || user.email);

  const adminBookings = await prisma.booking.findMany({
    where: { userId: user.id },
    orderBy: { startTime: 'asc' },
    select: {
      id: true,
      startTime: true,
      endTime: true,
      clientName: true,
      clientEmail: true,
      clientPhone: true,
      notes: true,
      status: true,
      createdAt: true,
    },
  });

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold text-gray-900">Appointments</h1>
          <p className="text-sm text-gray-500">
            View and manage upcoming and past appointments. Update booking setup in Settings.
          </p>
        </div>
      </div>

      <Link href="/dashboard/scheduling/booking-pages" className="inline-flex rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white">Booking pages, team availability and reports</Link>
      <AppointmentScheduleTable
            initialNow={Date.now()}
        bookings={adminBookings}
        timezone={user.timezone ?? 'UTC'}
        userSlug={user.id}
        canCancel
        manageAvailabilityHref="/dashboard/settings?tab=scheduling"
      />
    </div>
  );
}
