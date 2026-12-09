import React from 'react';
import { afterAll, beforeEach, expect, it, vi } from 'vitest';
import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { getDashboardRecordCounts } from '@/lib/dashboard-record-counts';
import { GET as getDashboardSummary } from '@/app/api/dashboard/summary/route';
import InvoicesPage from '@/app/dashboard/(with-shell)/invoices/page';

vi.mock('@/lib/auth', () => ({ getCurrentUser: vi.fn() }));
vi.mock('@/lib/prisma', () => {
  const count = () => vi.fn().mockResolvedValue(0);
  return { default: {
    lead: { count: count() },
    client: { count: count() },
    user: { count: count(), findMany: vi.fn().mockResolvedValue([]) },
    proposal: { count: count() },
    contract: { count: count() },
    invoice: { count: count(), findMany: vi.fn().mockResolvedValue([]) },
    recurringInvoice: { count: count() },
  } };
});
vi.stubGlobal('React', React);
afterAll(() => { vi.unstubAllGlobals(); });
beforeEach(() => { vi.clearAllMocks(); });

const viewer = { id: 'seller-b', role: 'SUPERADMIN', companyId: 'workspace-b' } as const;
const sessionViewer = viewer as NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

it('uses the same personal invoice scope in the list and summary for a platform administrator', async () => {
  vi.mocked(getCurrentUser).mockResolvedValue(sessionViewer);
  await InvoicesPage({});
  await getDashboardRecordCounts(viewer, viewer.companyId);

  const where = { userId: viewer.id, status: { not: 'VOID' } };
  expect(prisma.invoice.findMany).toHaveBeenCalledWith(expect.objectContaining({ where }));
  expect(prisma.invoice.count).toHaveBeenCalledWith({ where });
  expect(prisma.lead.count).toHaveBeenCalledWith({
    where: { companyId: viewer.companyId, assignedToId: viewer.id, archived: false },
  });
  expect(prisma.client.count).toHaveBeenCalledWith({
    where: { companyId: viewer.companyId, assignedToId: viewer.id, archived: false, isLead: false },
  });
});

it('counts workspace records for owners and excludes legacy lead records from the client total', async () => {
  await getDashboardRecordCounts({ ...viewer, role: 'OWNER' }, viewer.companyId);
  expect(prisma.lead.count).toHaveBeenCalledWith({ where: { companyId: viewer.companyId, archived: false } });
  expect(prisma.client.count).toHaveBeenCalledWith({ where: { companyId: viewer.companyId, archived: false, isLead: false } });
  expect(prisma.invoice.count).toHaveBeenCalledWith({ where: { user: { companyId: viewer.companyId }, status: { not: 'VOID' } } });
});

it('keeps the invoice list scoped to the seller when a workspace administrator has no workspace', async () => {
  vi.mocked(getCurrentUser).mockResolvedValue({ ...sessionViewer, role: 'ADMIN', companyId: '' });
  await InvoicesPage({});
  expect(prisma.invoice.findMany).toHaveBeenCalledWith(expect.objectContaining({
    where: { userId: viewer.id, status: { not: 'VOID' } },
  }));
});

it('rejects dashboard summary requests for another workspace before counting records', async () => {
  vi.mocked(getCurrentUser).mockResolvedValue(sessionViewer);
  const response = await getDashboardSummary(new Request('http://localhost/api/dashboard/summary?companyId=workspace-a'));
  expect(response.status).toBe(403);
  expect(prisma.invoice.count).not.toHaveBeenCalled();
});
