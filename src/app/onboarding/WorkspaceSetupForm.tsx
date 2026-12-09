'use client';

import { useActionState, useEffect, useRef, useState, type FormEvent } from 'react';
import CustomPaymentInstructions from '@/components/invoicing/CustomPaymentInstructions';
import { personalName, workspaceName } from '@/lib/workspace-onboarding';
import { completeWorkspaceSetup } from './actions';

type Props = { setup: 'owner' | 'member'; initialName: string; initialCustomPaymentInstructions?: string | null };

export function WorkspaceSetupForm({ setup, initialName, initialCustomPaymentInstructions }: Props) {
  const [error, submit, pending] = useActionState(completeWorkspaceSetup, '', '/onboarding');
  const [paymentStep, setPaymentStep] = useState(false);
  const [name, setName] = useState(initialName);
  const [nameError, setNameError] = useState(false);
  const [instructions, setInstructions] = useState(initialCustomPaymentInstructions ?? '');
  const [useInstructions, setUseInstructions] = useState(Boolean(initialCustomPaymentInstructions?.trim()));
  const paymentHeading = useRef<HTMLHeadingElement>(null);
  const owner = setup === 'owner';

  useEffect(() => {
    if (paymentStep) paymentHeading.current?.focus();
  }, [paymentStep]);

  function advanceOwner(event: FormEvent<HTMLFormElement>) {
    if (!owner || paymentStep) return;
    event.preventDefault();
    if (!workspaceName(personalName(name))) {
      setNameError(true);
      return;
    }
    setPaymentStep(true);
  }

  return (
    <form action={submit} onSubmit={advanceOwner} className="group space-y-6">
      {paymentStep ? (
        <>
          <div className="space-y-2">
            <h1 className="text-2xl font-semibold" ref={paymentHeading} tabIndex={-1}>Payment Details</h1>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Add optional payment instructions for your invoices. You can set up Stripe, Venmo, Zelle, and checks later in Business Settings.
            </p>
          </div>
          <input type="hidden" name="name" value={name} />
          <CustomPaymentInstructions enabled={useInstructions} value={instructions}
            onEnabledChange={setUseInstructions} onChange={setInstructions} disabled={pending} />
        </>
      ) : (
        <>
          <h1 className="text-2xl font-semibold">{owner ? 'Set up your workspace' : 'Set up your profile'}</h1>
          <div>
            <label htmlFor="setup-name" className="block font-medium">
              {owner ? 'What name should clients see?' : 'Your name'}
            </label>
            {owner && <p id="name-help" className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              Use your own name or your business name. This appears on your booking page and invoices. You can change it later.
            </p>}
            <input id="setup-name" className="mt-2 block w-full rounded-md border border-zinc-400 bg-transparent px-3 py-2"
              name="name" autoComplete={owner ? 'organization' : 'name'}
              aria-describedby={owner ? 'name-help' : undefined} required
              pattern={String.raw`.*\S.*`} value={name} onChange={event => {
                setName(event.target.value);
                setNameError(false);
              }} />
            {nameError && <p role="alert" className="mt-2 text-sm text-red-600">Enter the name your clients should see.</p>}
          </div>
        </>
      )}
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      {paymentStep ? (
        <div className="flex flex-wrap items-center gap-3">
          <button className="btn-ui" type="button" disabled={pending}
            onClick={() => setPaymentStep(false)}>Back</button>
          {useInstructions && (
            <button className="btn-ui btn-ui-primary" type="submit" disabled={pending}>
              {pending ? 'Saving?' : 'Finish setup'}
            </button>
          )}
          <button className={useInstructions ? 'btn-ui' : 'btn-ui btn-ui-primary'} type="submit"
            name="skipPaymentDetails" value="on" formNoValidate disabled={pending}>
            {pending && !useInstructions ? 'Saving?' : 'Skip for now'}
          </button>
        </div>
      ) : (
        <button className="btn-ui btn-ui-primary group-invalid:invisible" disabled={pending} type="submit">
          {pending ? 'Saving?' : owner ? 'Continue' : 'Finish setup'}
        </button>
      )}
    </form>
  );
}
