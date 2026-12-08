'use client';

import { useActionState, useState } from 'react';
import CustomPaymentInstructions from '@/components/invoicing/CustomPaymentInstructions';
import { completeWorkspaceSetup } from './actions';

type Props = { setup: 'owner' | 'member'; initialName: string; initialCustomPaymentInstructions?: string | null };

export function WorkspaceSetupForm({ setup, initialName, initialCustomPaymentInstructions }: Props) {
  const [error, submit, pending] = useActionState(completeWorkspaceSetup, '', '/onboarding');
  const inputClass = 'mt-2 block w-full rounded-md border border-zinc-400 bg-transparent px-3 py-2';
  const owner = setup === 'owner';
  const [instructions, setInstructions] = useState(initialCustomPaymentInstructions ?? '');
  const [useInstructions, setUseInstructions] = useState(Boolean(initialCustomPaymentInstructions?.trim()));

  return (
    <form action={submit} className="group space-y-6">
      <div>
        <label htmlFor="setup-name" className="block font-medium">
          {owner ? 'What name should clients see?' : 'Your name'}
        </label>
        {owner && <p id="name-help" className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Use your own name or your business name. This appears on your booking page and invoices. You can change it later.
        </p>}
        <input id="setup-name" className={inputClass} name="name" autoComplete={owner ? 'organization' : 'name'}
          aria-describedby={owner ? 'name-help' : undefined} required
          pattern={String.raw`.*\S.*`} defaultValue={initialName} />
      </div>
      {owner && <CustomPaymentInstructions enabled={useInstructions} value={instructions}
        onEnabledChange={setUseInstructions} onChange={setInstructions} disabled={pending} />}
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <button className="btn-ui btn-ui-primary group-invalid:invisible" disabled={pending} type="submit">
        {pending ? 'Saving…' : 'Finish setup'}
      </button>
    </form>
  );
}
