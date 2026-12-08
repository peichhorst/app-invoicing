// src/app/dashboard/profile/page.tsx
import { redirect } from 'next/navigation';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Profile' };

export default async function ProfilePage() {
  redirect('/dashboard/settings?tab=profile');
}
