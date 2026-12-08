// src/lib/auth.ts
import bcrypt from 'bcryptjs';
import { canImpersonate } from './impersonation-access';
import { cookies } from 'next/headers';
import * as crypto from 'crypto';

// Import prisma directly - Prisma v5 works fine with direct imports in Next.js
import prisma from './prisma';

// Define minimal types to avoid dependency on @prisma/client
interface User {
  id: string;
  name: string;
  email: string;
  password: string;
  role: string;
  isConfirmed: boolean;
  switchBackEmail?: string;
  planTier: string;
  proTrialEndsAt?: Date | string;
  proTrialReminderSent?: boolean;
  companyId?: string;
  createdAt?: Date | string;
  updatedAt?: Date | string;
  [key: string]: any;
}

interface Company {
  id: string;
  name: string;
  ownerId: string;
  createdAt?: Date | string;
  updatedAt?: Date | string;
  [key: string]: any;
}

interface Position {
  id: string;
  name: string;
}

// Define the combined types
type UserWithCompany = User & { company?: Company | null };
type UserWithPosition = User & { positionCustom?: Position | null };
import { ensureTrialState } from './plan';

export const SESSION_COOKIE = 'session_token';
const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

function isMissingColumnError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const maybeCode = (error as { code?: unknown }).code;
  return maybeCode === 'P2022';
}

const BASE_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  password: true,
  createdAt: true,
  updatedAt: true,
  enableVideo: true,
  videoLink: true,
  enablePhone: true,
  phoneNumber: true,
  enableInPerson: true,
  location: true,
  timezone: true,
  companyName: true,
  logoDataUrl: true,
  signatureDataUrl: true,
  phone: true,
  website: true,
  planTier: true,
  role: true,
  position: true,
  positionId: true,
  reportsToId: true,
  companyId: true,
  mailToAddressEnabled: true,
  mailToAddressTo: true,
  stripeAccountId: true,
  stripePublishableKey: true,
  venmoHandle: true,
  zelleHandle: true,
  stripeCustomerId: true,
  stripeSubscriptionId: true,
  trackdriveLeadToken: true,
  trackdriveLeadEnabled: true,
  proTrialEndsAt: true,
  proTrialReminderSent: true,
  defaultPaymentMethodId: true,
  subscriptionCancelAt: true,
  lastSeenAt: true,
  isConfirmed: true,
  inviteToken: true,
  inviteTokenExpires: true,
  googleCalendarConnected: true,
  googleRefreshToken: true,
  googleAccessToken: true,
  googleTokenExpiresAt: true,
  googleCalendarEmail: true,
  googleWatchChannelId: true,
  googleWatchResourceId: true,
  googleWatchExpiration: true,
  isOnboarded: true,
} as const;

async function findUserForSession(prismaClient: ReturnType<typeof getPrismaClient>, userId: string) {
  try {
    return await prismaClient.user.findUnique({
      where: { id: userId },
      select: {
        ...BASE_USER_SELECT,
        outboundEmailProvider: true,
      },
    });
  } catch (error) {
    if (!isMissingColumnError(error)) {
      throw error;
    }

    const fallbackUser = await prismaClient.user.findUnique({
      where: { id: userId },
      select: BASE_USER_SELECT,
    });

    if (!fallbackUser) return null;
    return {
      ...fallbackUser,
      outboundEmailProvider: 'clientwave',
    };
  }
}

function normalizeCookieDomain(input?: string | null): string | undefined {
  if (!input) return undefined;
  const trimmed = input.trim();
  if (!trimmed) return undefined;

  // Accept full URLs, plain hosts, and optional leading dot.
  let candidate = trimmed;
  try {
    if (/^https?:\/\//i.test(trimmed)) {
      candidate = new URL(trimmed).hostname;
    }
  } catch {
    return undefined;
  }

  candidate = candidate
    .replace(/^www\./i, '')
    .replace(/\/.*$/, '')
    .replace(/:\d+$/, '')
    .replace(/^\.+/, '');

  if (!candidate || candidate === 'localhost' || /^\d{1,3}(\.\d{1,3}){3}$/.test(candidate)) {
    return undefined;
  }

  return `.${candidate.toLowerCase()}`;
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

function getPrismaClient() {
  // Return the imported prisma client directly
  return prisma;
}

export const BACKUP_COOKIE = 'session_token_backup';
export const LEGACY_IMPERSONATING_COOKIE = 'impersonating_session';
const SUPPORT_PREFIX = 'support.';

function supportPrefixFor(originalToken: string) {
  return SUPPORT_PREFIX + crypto.createHash('sha256').update(originalToken).digest('hex') + '.';
}

/** Resolve the original, still-authenticated account without exposing its token to the browser UI. */
export async function getOriginalSession(cookieStore: Awaited<ReturnType<typeof cookies>>) {
  const current = cookieStore.get(SESSION_COOKIE)?.value;
  const original = cookieStore.get(BACKUP_COOKIE)?.value;
  if (!current || !original || current === original || original.startsWith(SUPPORT_PREFIX)) return null;
  const bound = current.startsWith(supportPrefixFor(original));
  const legacy = !current.startsWith(SUPPORT_PREFIX) && cookieStore.get(LEGACY_IMPERSONATING_COOKIE)?.value === '1';
  if (!bound && !legacy) return null;
  const session = await prisma.session.findUnique({
    where: { token: original },
    select: { expiresAt: true, user: { select: { id: true, email: true, isConfirmed: true, role: true, companyId: true } } },
  });
  if (!session?.user?.isConfirmed || (session.expiresAt && session.expiresAt <= new Date())) return null;
  return { user: session.user, token: original, bound };
}

export async function createSession(userId: string, originalToken?: string) {
  const token = (originalToken ? supportPrefixFor(originalToken) : '') + crypto.randomUUID();
  const expiresAt = new Date(Date.now() + SESSION_MAX_AGE * 1000);

  const prisma = getPrismaClient();
  await prisma.session.create({
    data: {
      token,
      userId,
      expiresAt,
    },
  });

  return { token, expiresAt };
}

export function sessionCookieOptions() {
  const isProd = process.env.NODE_ENV === 'production';
  const cookieDomain = isProd
    ? normalizeCookieDomain(process.env.COOKIE_DOMAIN) ||
      (() => {
        const appUrl = process.env.NEXT_PUBLIC_APP_URL;
        if (!appUrl) return undefined;
        return normalizeCookieDomain(appUrl);
      })()
    : undefined;
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production', // Only secure in production
    sameSite: 'lax' as const,
    path: '/',
    maxAge: SESSION_MAX_AGE,
    expires: new Date(Date.now() + SESSION_MAX_AGE * 1000),
    ...(cookieDomain ? { domain: cookieDomain } : {}),
  };
}

export async function destroySession(token?: string) {
  const cookieStore = await cookies();
  const existingToken = token || cookieStore.get(SESSION_COOKIE)?.value;
  if (existingToken) {
    const prisma = getPrismaClient();
    await prisma.session.deleteMany({ where: { token: existingToken } });
  }
}

export async function getCurrentUser(): Promise<(User & { company?: Company | null; positionCustom?: Position | null }) | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const prisma = getPrismaClient();
  if (!prisma) {
    console.warn('Prisma client not available, returning null user');
    return null;
  }

  // Your real session logic (adapt as needed, e.g., for NextAuth custom session)
  let session;
  try {
    session = await prisma.session.findUnique({
      where: { token },
    });
    
    // Manually populate the user relationship since Prisma relations might not be included
    if (session) {
      const user = await findUserForSession(prisma, session.userId);
      
      if (user) {
        let company = null;
        if (user.companyId) {
          try {
            // Select explicit fields so auth does not break when newer Company columns
            // exist in schema but not yet in the deployed DB.
            company = await prisma.company.findUnique({
              where: { id: user.companyId },
              select: {
                id: true,
                name: true,
                isOnboarded: true,
                ownerId: true,
                website: true,
                logoUrl: true,
                email: true,
                phone: true,
                addressLine1: true,
                addressLine2: true,
                city: true,
                state: true,
                postalCode: true,
                country: true,
                stripeAccountId: true,
                stripePublishableKey: true,
                stripeFeeResponsibility: true,
                stripePaymentMethodCard: true,
                stripePaymentMethodAch: true,
                stripeAccountType: true,
                stripeWebhookMode: true,
                stripeWebhookStatus: true,
                stripeWebhookLastError: true,
                venmoHandle: true,
                zelleHandle: true,
                mailToAddressEnabled: true,
                mailToAddressTo: true,
                industry: true,
                iconUrl: true,
                slogan: true,
                primaryColor: true,
                useHeaderLogo: true,
                updatedAt: true,
              },
            });
          } catch (companyError) {
            if (isMissingColumnError(companyError)) {
              console.warn('Company schema drift detected while resolving auth session; continuing without company hydration.');
            } else {
              throw companyError;
            }
          }
        }

        // For positionCustom, return null since we don't have a position table in our mock
        (session as any).user = {
          ...user,
          company,
          positionCustom: null
        };
      }
    }
  } catch (err) {
    console.error('Prisma session query failed:', err);
    return null;
  }

  if (!session) return null;

  if (session.expiresAt) {
    // Handle both string and Date formats for expiresAt
    let expiresAtDate: Date;
    if (typeof session.expiresAt === 'string') {
      expiresAtDate = new Date(session.expiresAt);
    } else if (session.expiresAt instanceof Date) {
      expiresAtDate = session.expiresAt;
    } else {
      console.error('Invalid expiresAt format:', typeof session.expiresAt);
      return null;
    }
    
    if (expiresAtDate.getTime() < Date.now()) {
      try {
        const prisma = getPrismaClient();
        await prisma.session.delete({ where: { token } });
      } catch (error) {
        console.error('Failed to delete expired session:', error);
      }
      return null;
    }
  }

  if (!session.user) {
    console.error('Session found but user not included or not found');
    return null;
  }

  // Ensure the user object has required fields
  const userWithDefaults = {
    ...session.user,
    role: session.user.role || 'USER',
    planTier: session.user.planTier || 'FREE'
  };

  const original = await getOriginalSession(cookieStore);
  if (original && !canImpersonate(original.user, userWithDefaults)) return null;
  if (token.startsWith(SUPPORT_PREFIX) && !original?.bound) return null;
  if (userWithDefaults.isConfirmed !== true && !(original?.bound && original.user.role === 'SUPERADMIN')) return null;

  const updated = await ensureTrialState(userWithDefaults);
  return original ? { ...updated, switchBackEmail: original.user.email } : updated;
}
