'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ProfileForm } from '@/app/dashboard/(with-shell)/profile/ProfileForm';
import CompanySettings from '@/app/dashboard/(with-shell)/profile/CompanySettings';
import { SchedulingForm } from '../scheduling/SchedulingForm';
import IntegrationsPanel from '../settings/IntegrationsPanel';
import type { AvailabilityEntry } from '../scheduling/actions';

type OnboardingUser = {
  id: string;
  name?: string | null;
  email?: string | null;
  role?: string | null;
  companyName?: string | null;
  logoDataUrl?: string | null;
  signatureDataUrl?: string | null;
  phone?: string | null;
  timezone?: string | null;
  stripeAccountId?: string | null;
  stripePublishableKey?: string | null;
  venmoHandle?: string | null;
  zelleHandle?: string | null;
  mailToAddressEnabled?: boolean | null;
  mailToAddressTo?: string | null;
  trackdriveLeadToken?: string | null;
  trackdriveLeadEnabled?: boolean | null;
  reportsToId?: string | null;
  positionId?: string | null;
  enablePhone?: boolean | null;
  enableVideo?: boolean | null;
  enableInPerson?: boolean | null;
  googleCalendarConnected?: boolean | null;
  googleCalendarEmail?: string | null;
  outboundEmailProvider?: 'clientwave' | 'google' | null;
    company?: {
      id: string;
      name?: string | null;
      website?: string | null;
      logoUrl?: string | null;
      iconUrl?: string | null;
      phone?: string | null;
    email?: string | null;
    addressLine1?: string | null;
    addressLine2?: string | null;
    city?: string | null;
    state?: string | null;
    postalCode?: string | null;
    country?: string | null;
    primaryColor?: string | null;
    useHeaderLogo?: boolean | null;
    updatedAt?: string | null;
    stripeAccountId?: string | null;
    stripePublishableKey?: string | null;
    stripeAccountType?: 'none' | 'standard' | 'express' | 'custom' | null;
    stripeFeeResponsibility?: 'business_absorbs' | 'client_pays' | null;
    venmoHandle?: string | null;
    zelleHandle?: string | null;
    mailToAddressEnabled?: boolean | null;
    mailToAddressTo?: string | null;
    customPaymentInstructions?: string | null;
    trackdriveLeadToken?: string | null;
    trackdriveLeadEnabled?: boolean | null;
    industry?: string | null;
  } | null;
};

type OnboardingWizardProps = {
  user: OnboardingUser;
  showBusiness?: boolean;
  onCompleteHref?: string;
  availability?: AvailabilityEntry[];
  bookingLink?: string | null;
  embedSnippet?: string | null;
  initialStep?: OnboardingStep;
  showBookingLink?: boolean;
  showEmbedSnippet?: boolean;
};

export type OnboardingStep = 1 | 2 | 3 | 4;

export function OnboardingWizard({
  user,
  showBusiness = true,
  onCompleteHref,
  availability = [],
  bookingLink,
  embedSnippet,
  initialStep,
  showBookingLink = true,
  showEmbedSnippet = false,
}: OnboardingWizardProps) {
  const router = useRouter();
  const businessStep: OnboardingStep = 1;
  const profileStep: OnboardingStep = showBusiness ? 2 : 1;
  const integrationsStep: OnboardingStep = showBusiness ? 3 : 2;
  const schedulingStep: OnboardingStep = showBusiness ? 4 : 3;
  const [step, setStep] = useState<OnboardingStep>(initialStep ?? businessStep);
  const initialStepRef = useRef<OnboardingStep | undefined>(initialStep);
  const [businessPrimaryColor, setBusinessPrimaryColor] = useState<string | null>(
    user.company?.primaryColor ?? null
  );

  useEffect(() => {
    if (initialStep && initialStep !== initialStepRef.current) {
      initialStepRef.current = initialStep;
      setStep(initialStep);
    }
  }, [initialStep]);

  useEffect(() => {
    setBusinessPrimaryColor(user.company?.primaryColor ?? null);
  }, [user.company?.primaryColor]);

  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<string | null | undefined>).detail;
      if (typeof detail === 'string' && detail.trim()) {
        setBusinessPrimaryColor(detail.trim());
      }
    };
    window.addEventListener('accent-color-updated', handler);
    return () => window.removeEventListener('accent-color-updated', handler);
  }, []);

  const company = user.company;
  const goToStep = (nextStep: OnboardingStep) => {
    setStep(nextStep);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const tabBaseClass =
    'rounded-xl border-2 px-6 py-4 text-left transition';
  const renderStepButton = (
    targetStep: OnboardingStep,
    label: string
  ) => {
    const isActive = step === targetStep;
    return (
      <button
        type="button"
        onClick={() => goToStep(targetStep)}
        className={`${tabBaseClass} ${
          isActive
            ? 'border-brand-primary-600 bg-brand-primary-600 text-white shadow-lg'
            : 'border-zinc-200 bg-white text-zinc-600 hover:border-brand-primary-300 hover:bg-brand-primary-50'
        }`}
        aria-current={isActive ? 'step' : undefined}
      >
        <span className="block text-base font-semibold">{label}</span>
      </button>
    );
  };

  return (
    <div className="space-y-6">
      <div className={`grid gap-3 mb-4 ${showBusiness ? 'md:grid-cols-4' : 'md:grid-cols-3'}`}>
        {showBusiness && renderStepButton(businessStep, 'Business')}
        {renderStepButton(profileStep, 'Profile')}
        {renderStepButton(integrationsStep, 'Integrations')}
        {renderStepButton(schedulingStep, 'Scheduling')}
      </div>

      {showBusiness && step === businessStep && company && (
        <CompanySettings
            key={`${company.id}-${company.updatedAt ?? ''}`}
            initialName={company.name ?? ''}
            initialWebsite={company.website ?? null}
            initialLogoUrl={company.logoUrl ?? null}
            initialIconUrl={company.iconUrl ?? null}
            initialPhone={company.phone ?? null}
            initialEmail={company.email ?? user.email ?? null}
            initialStripeAccountId={company.stripeAccountId ?? null}
            initialStripePublishableKey={company.stripePublishableKey ?? null}
            initialStripeFeeResponsibility={company.stripeFeeResponsibility ?? null}
            stripeAccountType={company.stripeAccountType ?? null}
            initialVenmoHandle={company.venmoHandle ?? null}
            initialZelleHandle={company.zelleHandle ?? null}
            initialMailToAddressEnabled={company.mailToAddressEnabled ?? null}
            initialMailToAddressTo={company.mailToAddressTo ?? null}
            initialCustomPaymentInstructions={company.customPaymentInstructions ?? null}
            initialTrackdriveToken={company.trackdriveLeadToken ?? null}
            initialTrackdriveEnabled={company.trackdriveLeadEnabled ?? null}
            initialAddress={{
              addressLine1: company.addressLine1 ?? null,
              addressLine2: company.addressLine2 ?? null,
              city: company.city ?? null,
              state: company.state ?? null,
              postalCode: company.postalCode ?? null,
              country: company.country ?? null,
            }}
            role={user.role}
            initialPrimaryColor={businessPrimaryColor ?? null}
            initialUseHeaderLogo={company.useHeaderLogo ?? null}
            initialIndustry={company.industry ?? null}
            onboardingMode
            onSaveSuccess={() => goToStep(profileStep)}
            hidePersonalFields
        />
      )}

      {step === profileStep && (
        <ProfileForm
            initial={{
              name: user.name ?? '',
              email: user.email ?? '',
              companyName: user.companyName ?? '',
              logoDataUrl: user.logoDataUrl ?? '',
              signatureDataUrl: user.signatureDataUrl ?? '',
              phone: user.phone ?? '',
              timezone: user.timezone ?? null,
              stripeAccountId: user.stripeAccountId ?? '',
              stripePublishableKey: user.stripePublishableKey ?? '',
              venmoHandle: user.venmoHandle ?? '',
              zelleHandle: user.zelleHandle ?? '',
              mailToAddressEnabled: user.mailToAddressEnabled ?? null,
              mailToAddressTo: user.mailToAddressTo ?? '',
              trackdriveLeadToken: user.trackdriveLeadToken ?? '',
              trackdriveLeadEnabled: user.trackdriveLeadEnabled ?? false,
              reportsToId: user.reportsToId ?? null,
              positionId: user.positionId ?? null,
            }}
            canAcceptPayments={true}
            isOwner={user.role === 'OWNER'}
            isAdmin={user.role === 'ADMIN'}
            positions={[]}
            showPaymentAndLead={false}
            showProfileDetails={true}
            onboardingMode
            skipRedirect
            onSaveSuccess={() => goToStep(integrationsStep)}
          simplePositionInput
          allowSetAsAdministrator={Boolean(user.role)}
          initialRole={user.role ?? null}
          wrapActionsInCard
        />
      )}

      {step === integrationsStep && (
        <IntegrationsPanel
          userId={user.id}
          googleCalendarConnected={user.googleCalendarConnected ?? false}
          googleCalendarEmail={user.googleCalendarEmail ?? null}
          initialOutboundEmailProvider={user.outboundEmailProvider ?? 'clientwave'}
        />
      )}

      {step === schedulingStep && (
        <SchedulingForm
          availability={availability}
          bookingLink={bookingLink}
          heading="Scheduling"
          compactInnerSectionHeadings
          initialMeetingTypes={{
            enablePhone: user.enablePhone ?? false,
            enableVideo: user.enableVideo ?? false,
            enableInPerson: user.enableInPerson ?? false,
            }}
            userId={user.id}
            embedSnippet={embedSnippet}
            isOnboarding={true}
            showBookingLink={showBookingLink}
            showEmbedSnippet={showEmbedSnippet}
            onSubmit={() => {
              // Always redirect to dashboard on completion
              router.push(onCompleteHref || '/dashboard');
            }}
        />
      )}
    </div>
  );
}
