import { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { requiredWorkspaceSetup } from '@/lib/workspace-onboarding';
import { getCurrentUser } from '@/lib/auth';

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/');
  }

  if (requiredWorkspaceSetup(user)) redirect('/onboarding');
  return children;
}
