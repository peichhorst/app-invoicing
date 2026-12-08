import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { workspaceName, personalName, requiredWorkspaceSetup } from '@/lib/workspace-onboarding';
import { WorkspaceSetupForm } from './WorkspaceSetupForm';

export default async function OnboardingPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  const setup = requiredWorkspaceSetup(user);
  if (!setup) redirect('/dashboard');

  const companyName = workspaceName(user.company?.name) || workspaceName(user.companyName);
  const initialName = (setup === 'owner' && companyName) || personalName(user.name);
  return (
    <section className="mx-auto max-w-md px-5 py-12">
      <h1 className="mb-7 text-2xl font-semibold">
        {setup === 'owner' ? 'Set up your workspace' : 'Set up your profile'}
      </h1>
      <WorkspaceSetupForm setup={setup} initialName={initialName} initialCustomPaymentInstructions={setup === 'owner' ? user.company?.customPaymentInstructions : null} />
    </section>
  );
}
