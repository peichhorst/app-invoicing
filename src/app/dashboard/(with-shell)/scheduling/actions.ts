"use server";

import prisma from '@/lib/prisma';
import { withHostBookingLocks } from '@/services/booking-reservations';
import { availabilityEntrySchema } from '@/lib/scheduling-validation';
import { canManageHostBookings } from '@/lib/scheduling-permissions';
import { getCurrentUser } from '@/lib/auth';
import { revalidatePath } from 'next/cache';
import { daysOfWeek, normalizeSlug } from './helpers';

export type AvailabilityEntry = {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  duration: number;
  buffer: number;
  isActive: boolean;
};

const DEFAULT_MEETING_DURATION = 30;
const MIN_MEETING_DURATION = 5;
const MAX_MEETING_DURATION = 480;

function normalizeMeetingDuration(durationInput: unknown) {
  const rawValue = Number(durationInput);
  if (!Number.isFinite(rawValue)) return DEFAULT_MEETING_DURATION;
  const roundedValue = Math.round(rawValue);
  if (roundedValue < MIN_MEETING_DURATION) return MIN_MEETING_DURATION;
  if (roundedValue > MAX_MEETING_DURATION) return MAX_MEETING_DURATION;
  return roundedValue;
}

export async function getAvailabilityForUser(userId: string) {
  const actor = await getCurrentUser();
  if (!actor) throw new Error('Not authenticated');
  if (actor.id !== userId) {
    const host = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, companyId: true } });
    if (!host || !canManageHostBookings(actor, host)) throw new Error('Forbidden');
  }
  return prisma.availability.findMany({
    where: { userId },
    orderBy: { dayOfWeek: 'asc' },
  });
}

export async function postAvailability(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) throw new Error('Not authenticated');

  const deletes: number[] = [];
  const updates: AvailabilityEntry[] = [];
  const meetingDuration = normalizeMeetingDuration(formData.get('meeting-duration'));

  for (const { value } of daysOfWeek) {
    const active = formData.get(`active-${value}`) === 'on';
    const startTime = (formData.get(`start-${value}`) as string | null)?.trim();
    const endTime = (formData.get(`end-${value}`) as string | null)?.trim();
    const buffer = Number(formData.get(`buffer-${value}`) ?? 0);

    if (!active) {
      deletes.push(value);
      continue;
    }
    if (!startTime || !endTime) throw new Error('Enter start and end times for every active day.');

    updates.push(availabilityEntrySchema.parse({
      dayOfWeek: value,
      startTime,
      endTime,
      duration: meetingDuration,
      buffer,
      isActive: true,
    }));
  }

  await withHostBookingLocks([user.id], async (tx) => {
  if (deletes.length) {
    await tx.availability.deleteMany({
      where: {
        userId: user.id,
        dayOfWeek: { in: deletes },
      },
    });
  }

  for (const entry of updates) {
    await tx.availability.upsert({
      where: {
        userId_dayOfWeek: {
          userId: user.id,
          dayOfWeek: entry.dayOfWeek,
        },
      },
      create: {
        userId: user.id,
        dayOfWeek: entry.dayOfWeek,
        startTime: entry.startTime,
        endTime: entry.endTime,
        duration: entry.duration,
        buffer: entry.buffer,
        isActive: true,
      },
      update: {
        startTime: entry.startTime,
        endTime: entry.endTime,
        duration: entry.duration,
        buffer: entry.buffer,
        isActive: true,
      },
    });
  }

  });

  revalidatePath('/dashboard/scheduling');
  revalidatePath('/dashboard/settings');
  revalidatePath('/dashboard/onboarding');
}

export async function postMeetingDuration(durationInput: number) {
  const user = await getCurrentUser();
  if (!user) throw new Error('Not authenticated');

  const meetingDuration = normalizeMeetingDuration(durationInput);

  const persisted = await prisma.availability.findMany({
    where: { userId: user.id },
    select: { dayOfWeek: true, startTime: true, endTime: true, buffer: true, isActive: true },
  });

  for (const entry of persisted) {
    await prisma.availability.upsert({
      where: {
        userId_dayOfWeek: {
          userId: user.id,
          dayOfWeek: entry.dayOfWeek,
        },
      },
      create: {
        userId: user.id,
        dayOfWeek: entry.dayOfWeek,
        startTime: entry.startTime,
        endTime: entry.endTime,
        duration: meetingDuration,
        buffer: entry.buffer,
        isActive: entry.isActive,
      },
      update: {
        duration: meetingDuration,
      },
    });
  }

  revalidatePath('/dashboard/scheduling');
  revalidatePath('/dashboard/settings');
  revalidatePath('/dashboard/onboarding');
}
