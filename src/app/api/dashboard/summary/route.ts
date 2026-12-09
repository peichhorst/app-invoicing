import { NextResponse } from 'next/server';
import { getDashboardRecordCounts } from '@/lib/dashboard-record-counts';
import { getCurrentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const companyId = searchParams.get('companyId');
  if (!companyId) {
    return NextResponse.json({ error: 'Missing companyId' }, { status: 400 });
  }
  const user = await getCurrentUser();
  if (!user || (user.companyId ?? user.company?.id) !== companyId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }
  return NextResponse.json(await getDashboardRecordCounts(user, companyId));
}
