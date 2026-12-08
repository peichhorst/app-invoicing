import { isAuthorizedCron } from '@/lib/cron-authorization';
import { NextResponse } from 'next/server';
import { processDueRecurringInvoices } from '@/services/SubscriptionService';

export async function GET(request: Request) {
  if (!isAuthorizedCron(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const result = await processDueRecurringInvoices();
  return NextResponse.json(result);
}
