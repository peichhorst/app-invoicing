import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

const ALLOWED_PROVIDERS = new Set(['clientwave', 'google']);

export async function PUT(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await request.json()) as { outboundEmailProvider?: unknown };
    const requestedProvider =
      typeof body.outboundEmailProvider === 'string' ? body.outboundEmailProvider.trim().toLowerCase() : '';

    if (!ALLOWED_PROVIDERS.has(requestedProvider)) {
      return NextResponse.json({ error: 'Invalid outbound email provider' }, { status: 400 });
    }

    if (requestedProvider === 'google' && !user.googleCalendarConnected) {
      return NextResponse.json(
        { error: 'Connect Google before enabling Gmail sending.' },
        { status: 400 },
      );
    }

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        outboundEmailProvider: requestedProvider as 'clientwave' | 'google',
      },
      select: {
        id: true,
        outboundEmailProvider: true,
        googleCalendarConnected: true,
      },
    });

    return NextResponse.json({
      success: true,
      outboundEmailProvider: updatedUser.outboundEmailProvider,
      googleCalendarConnected: updatedUser.googleCalendarConnected,
    });
  } catch (error) {
    console.error('Failed to update outbound email provider:', error);
    return NextResponse.json({ error: 'Failed to update outbound email provider' }, { status: 500 });
  }
}
