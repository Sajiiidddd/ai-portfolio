import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};

/**
 * False in the server HTML, true once React is attached.
 * Use it to disable inputs until then: anything typed earlier never reaches
 * React state, so the text is lost and the submit button stays disabled.
 */
export function useHydrated() {
  return useSyncExternalStore(subscribe, () => true, () => false);
}
