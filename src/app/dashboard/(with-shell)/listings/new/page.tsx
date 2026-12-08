import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import ListingCreateForm from '../ListingCreateForm';

export default async function NewListingPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/');
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold text-zinc-900">New Listing</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Create seller-owned inventory and wrap it in a listing without mixing it into the billing product catalog.
        </p>
      </div>

      <ListingCreateForm />
    </div>
  );
}
