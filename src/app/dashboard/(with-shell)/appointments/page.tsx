'use server';

import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { getEmbedSnippet } from '@/components/EmbedSnippet';
import { SchedulingShareEmbedSection } from '@/components/SchedulingShareEmbedSection';
import { buildBookingLink, daysOfWeek, normalizeSlug } from '../scheduling/helpers';
import { getAvailabilityForUser } from '../scheduling/actions';
import { AppointmentScheduleTable } from '@/components/AppointmentScheduleTable';

export default async function AppointmentsPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/dashboard');
  }

  const baseSlug = normalizeSlug(user.slug || user.name || user.companyName || user.email);
  const bookingLink = buildBookingLink(baseSlug);
  const availability = await getAvailabilityForUser(user.id);
  const availabilityMap = new Map(availability.map((entry) => [entry.dayOfWeek, entry]));
  const activeDaySummaries = daysOfWeek
    .filter(({ value }) => Boolean(availabilityMap.get(value)?.isActive))
    .map(({ label, value }) => {
      const selected = availabilityMap.get(value);
      if (!selected) return `${label}: Not saved yet`;
      return `${label}: ${selected.startTime} - ${selected.endTime} (${selected.duration}m + ${selected.buffer}m buffer)`;
    });
  const hasAnyActiveDay = activeDaySummaries.length > 0;
  const embedSnippet = getEmbedSnippet({
    userId: user.id,
    meetingTypes: [
      ...(user.enablePhone ? ['phone'] : []),
      ...(user.enableVideo ? ['video'] : []),
      ...(user.enableInPerson ? ['inperson'] : []),
    ],
    timeZone: user.timezone ?? null,
  });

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
      <SchedulingShareEmbedSection
        bookingLink={bookingLink}
        embedSnippet={embedSnippet}
        hasAnyActiveDay={hasAnyActiveDay}
        activeDaySummaries={activeDaySummaries}
        compactInnerSectionHeadings
        manageAvailabilityHref="/dashboard/settings?tab=scheduling"
      />

      <AppointmentScheduleTable
            initialNow={Date.now()}
        bookings={adminBookings}
        timezone={user.timezone ?? 'UTC'}
        userSlug={user.id}
        canCancel
      />
    </div>
  );
}
