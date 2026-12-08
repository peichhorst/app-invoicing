'use client';

import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';

const HrefEmptyDebugger = dynamic(
  () => import('./HrefEmptyDebugger').then((mod) => mod.HrefEmptyDebugger),
  { ssr: false }
);

export function DevHrefEmptyDebugger() {
  const pathname = usePathname();
  const isPublicBookingPage = pathname?.startsWith('/book/');

  if (process.env.NODE_ENV !== 'development') return null;
  if (isPublicBookingPage) return null;
  return <HrefEmptyDebugger />;
}
