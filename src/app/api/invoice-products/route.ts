import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import prisma from '@/lib/prisma';

/** List the active USD catalog for authenticated invoice editors. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const products = await prisma.product.findMany({
    where: { status: 'ACTIVE', currency: { equals: 'usd', mode: 'insensitive' } },
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
  });
  return NextResponse.json(products.map(({ id, name, description, unitAmount, currency, type, interval, intervalCount }) => ({
    id, name, description, unitAmount, currency, type, interval, intervalCount,
  })), { headers: { 'Cache-Control': 'no-store' } });
}
