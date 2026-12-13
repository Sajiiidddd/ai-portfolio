'use client';

import { createContext, useContext } from 'react';
import { useAnonId } from '@/hooks/useAnonId';

const AnonIdContext = createContext<string | null>(null);

export function useAnonIdContext() {
  return useContext(AnonIdContext);
}

export function ClientProvider({ children }: { children: React.ReactNode }) {
  // Null on the server and until the first effect runs. Always render children:
  // returning null here would strip every page's content out of the server HTML.
  const anonId = useAnonId();

  return (
    <AnonIdContext.Provider value={anonId}>
      {children}
    </AnonIdContext.Provider>
  );
}
