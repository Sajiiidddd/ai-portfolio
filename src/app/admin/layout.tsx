import type { Metadata } from 'next';
import HydratedOnly from '@/components/HydratedOnly';

export const metadata: Metadata = { title: 'Admin', robots: { index: false, follow: false } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <HydratedOnly>{children}</HydratedOnly>;
}
