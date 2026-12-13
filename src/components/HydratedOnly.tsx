'use client';

import { useHydrated } from '@/hooks/useHydrated';

/** Renders children only once they can respond. For screens that are all controls. */
export default function HydratedOnly({ children }: { children: React.ReactNode }) {
  return useHydrated() ? <>{children}</> : null;
}
