import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { createManualProSubscriptionId, isManualProSubscriptionId } from '@/lib/plan';
import type { Prisma } from '@prisma/client';

const CAN_MANAGE_USERS = new Set(['ADMIN', 'OWNER', 'SUPERADMIN']);
const EDITABLE_MEMBER_ROLES = new Set(['USER', 'ADMIN']);
const PLAN_TIERS = new Set(['FREE', 'PRO_TRIAL', 'PRO']);
const TRIAL_LENGTH_MS = 30 * 24 * 60 * 60 * 1000;

export async function PATCH(request: Request) {
  const user = await getCurrentUser();

  if (!user || !CAN_MANAGE_USERS.has(user.role)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }

  const url = new URL(request.url);
  const id = url.pathname.split('/').pop();

  if (!id) {
    return NextResponse.json({ error: 'Missing user id' }, { status: 400 });
  }

  const target = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      role: true,
      email: true,
      companyId: true,
      stripeSubscriptionId: true,
      company: {
        select: {
          owner: {
            select: { id: true, stripeSubscriptionId: true },
          },
        },
      },
    },
  });

  if (!target) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 });
  }

  // Company owners/admins can only edit members in their own workspace.
  if (user.role !== 'SUPERADMIN' && target.companyId !== user.companyId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }

  // Only ADMIN/SUPERADMIN can edit an OWNER
  if (target.role === 'OWNER' && user.role !== 'ADMIN' && user.role !== 'SUPERADMIN') {
    return NextResponse.json({ error: 'Only admins can edit owners' }, { status: 403 });
  }

  const body = await request.json();
  const { name, positionId, email, phone, logoDataUrl, reportsToId, role, planTier } = body;

  if (role !== undefined) {
    if (typeof role !== 'string' || !EDITABLE_MEMBER_ROLES.has(role)) {
      return NextResponse.json(
        { error: 'Only User and Admin are editable roles. Owner and Superadmin are structural roles.' },
        { status: 400 },
      );
    }
    if (target.role === 'OWNER' || target.role === 'SUPERADMIN') {
      return NextResponse.json({ error: 'Owner and Superadmin roles cannot be changed here.' }, { status: 400 });
    }
  }

  if (planTier !== undefined) {
    if (user.role !== 'SUPERADMIN') {
      return NextResponse.json({ error: 'Only a Superadmin can change plans.' }, { status: 403 });
    }
    if (typeof planTier !== 'string' || !PLAN_TIERS.has(planTier)) {
      return NextResponse.json({ error: 'Invalid plan tier.' }, { status: 400 });
    }

    const planOwner = target.company?.owner ?? target;
    const subscriptionId = planOwner.stripeSubscriptionId;
    const isStripeManaged = Boolean(subscriptionId && !isManualProSubscriptionId(subscriptionId));
    if (isStripeManaged) {
      return NextResponse.json(
        { error: 'This plan is managed by Stripe. Change or cancel its subscription through billing.' },
        { status: 409 },
      );
    }

    const planData =
      planTier === 'PRO'
        ? {
            planTier,
            stripeSubscriptionId: createManualProSubscriptionId(planOwner.id),
            proTrialEndsAt: null,
            proTrialReminderSent: false,
          }
        : planTier === 'PRO_TRIAL'
          ? {
              planTier,
              stripeSubscriptionId: null,
              proTrialEndsAt: new Date(Date.now() + TRIAL_LENGTH_MS),
              proTrialReminderSent: false,
            }
          : {
              planTier,
              stripeSubscriptionId: null,
              proTrialEndsAt: null,
              proTrialReminderSent: false,
            };

    await prisma.user.update({
      where: { id: planOwner.id },
      data: planData,
    });

    return NextResponse.json({ success: true, planTier });
  }

  const updateData: Prisma.UserUncheckedUpdateInput = {};
  if (name !== undefined) updateData.name = name;
  if (positionId !== undefined) updateData.positionId = positionId || null;
  if (email !== undefined) {
    if(typeof email!=='string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))return NextResponse.json({error:'Invalid email.'},{status:400});
    updateData.email = email.trim().toLowerCase();
    if(target.email?.trim().toLowerCase() !== updateData.email){
      updateData.isConfirmed = false;
      updateData.inviteToken=null;
      updateData.inviteTokenExpires=null;
    }
  }
  if (phone !== undefined) updateData.phone = phone;
  if (logoDataUrl !== undefined) updateData.logoDataUrl = logoDataUrl;
  if (reportsToId !== undefined) updateData.reportsToId = reportsToId || null;
  if (role !== undefined) updateData.role = role;

  await prisma.user.update({
    where: { id: target.id },
    data: updateData,
  });

  return NextResponse.json({ success: true });
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();

  if (!user || !CAN_MANAGE_USERS.has(user.role)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }

  const url = new URL(request.url);
  const id = url.pathname.split('/').pop();

  if (!id) {
    return NextResponse.json({ error: 'Missing user id' }, { status: 400 });
  }

  const target = await prisma.user.findUnique({
    where: { id },
    select: { id: true, role: true, companyId: true },
  });

  if (!target) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 });
  }

  // Only OWNER can delete non-owners from their company
  if (user.role === 'OWNER' && target.role !== 'OWNER' && target.companyId !== user.companyId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }

  // Only ADMIN/SUPERADMIN can delete an OWNER (and should cascade their entire company)
  if (target.role === 'OWNER' && user.role !== 'ADMIN' && user.role !== 'SUPERADMIN') {
    return NextResponse.json({ error: 'Only admins can delete owners' }, { status: 403 });
  }

  if (target.role === 'OWNER' && target.companyId) {
    // Delete the entire company; users are set with onDelete: Cascade for companyId
    await prisma.company.delete({ where: { id: target.companyId } });
    return NextResponse.json({ success: true, message: 'Owner and associated company users deleted.' });
  }

  // Non-owner delete
  await prisma.user.delete({ where: { id: target.id } });
  return NextResponse.json({ success: true });
}
