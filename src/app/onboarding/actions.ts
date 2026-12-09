'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { Prisma, Role } from '@prisma/client';
import { getCurrentUser } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { workspaceName, personalName, requiredWorkspaceSetup } from '@/lib/workspace-onboarding';

export async function completeWorkspaceSetup(_previous: string, form: FormData): Promise<string> {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  const setup = requiredWorkspaceSetup(user);
  if (!setup) redirect('/dashboard');

  const nameField = form.get('name');
  const value = typeof nameField === 'string' ? nameField.trim() : '';
  const name = setup === 'owner' ? workspaceName(personalName(value)) : personalName(value);
  if (!name) return setup === 'owner' ? 'Enter the name your clients should see.' : 'Enter your name.';
  let customPaymentInstructions: string | undefined;
  if (setup === 'owner' && form.get('skipPaymentDetails') !== 'on' && form.get('customPaymentInstructionsEnabled') === 'on') {
    const instructions = form.get('customPaymentInstructions');
    if (typeof instructions !== 'string' || !instructions.trim() || instructions.trim().length > 1000) {
      return 'Enter custom payment instructions of 1 to 1,000 characters or uncheck the option.';
    }
    customPaymentInstructions = instructions.trim();
  }
  const profileName = setup === 'owner' ? personalName(user.name) || name : name;

  try {
    await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const saved = await tx.user.updateMany({
        where: {
          id: user.id,
          isConfirmed: true,
          isOnboarded: false,
          role: user.role as Role,
          companyId: user.companyId ?? null,
        },
        data: { name: profileName, isOnboarded: true },
      });
      if (!saved.count || setup === 'member') return;

      let companyId = user.companyId;
      if (!companyId) {
        const company = await tx.company.upsert({
          where: { ownerId: user.id }, update: {}, create: { ownerId: user.id, name },
          select: { id: true },
        });
        companyId = company.id;
      }
      const company = await tx.company.update({
        where: { id: companyId, OR: [{ ownerId: user.id }, { ownerId: null }] },
        data: {
          name,
          isOnboarded: true,
          ...(customPaymentInstructions !== undefined ? { customPaymentInstructions } : {}),
        },
      });
      await tx.user.update({ where: { id: user.id }, data: { companyId: company.id, companyName: company.name } });
    });
  } catch (error) {
    console.error('Could not save workspace onboarding', error);
    return 'Your setup could not be saved. Please try again.';
  }
  revalidatePath('/', 'layout');
  redirect('/dashboard');
}
