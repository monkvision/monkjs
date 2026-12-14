import { RefObject, useEffect } from 'react';

/**
 * Fills the lookup input and triggers the lookup from the `search` URL param, once on mount.
 */
export function useSearchParamLookup(
  lookupRef: RefObject<HTMLInputElement | null>,
  onLookupInput: (value: string) => void,
) {
  useEffect(() => {
    const search = new URLSearchParams(window.location.search).get('search');
    const input = lookupRef.current;
    if (search && input) {
      input.value = search;
      onLookupInput(search);
    }
    // Only on mount: re-running would overwrite what the user typed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
