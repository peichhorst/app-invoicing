import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { ADMIN_ROLES } from '@/app/api/admin/products/utils';
import { parseProductList } from '@/lib/products';
import ProductCreateForm from '../../ProductCreateForm';

export const dynamic = 'force-dynamic';

export default async function EditProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const user = await getCurrentUser();
  if (!user || !ADMIN_ROLES.has(user.role)) redirect('/dashboard/products');
  const { slug } = await params;
  const product = await prisma.product.findUnique({ where: { slug } });
  if (!product) notFound();
  return <div className="mx-auto max-w-7xl space-y-6 p-6">
    <div><Link href="/dashboard/products" className="text-sm text-zinc-600 hover:underline">Back to catalog</Link>
      <h1 className="mt-2 text-3xl font-bold text-zinc-900">Edit Product</h1>
      <p className="mt-1 text-sm text-zinc-500">Update {product.name}.</p>
    </div>
    <ProductCreateForm key={`${product.id}-${product.updatedAt}`} initialProduct={{
      id: product.id, name: product.name, slug: product.slug, description: product.description,
      type: product.type, status: product.status, unitAmount: product.unitAmount, currency: product.currency,
      interval: product.interval, intervalCount: product.intervalCount,
      tags: parseProductList(product.tags), features: parseProductList(product.features),
    }} />
  </div>;
}
