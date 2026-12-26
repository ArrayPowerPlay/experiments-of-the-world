/**
 * Reads Galileo share parameters from the URL hash once on mount and whenever the hash changes.
 * Leaves the address bar untouched after applying, so playing does not rewrite the link.
 */
import { useEffect } from 'react';
import { parseRoute, splitHash } from '../../../router/routes';
import { labStore, type LabStore } from '../state/labStore';
import { applyLink, readLink, startChoices } from './link';

/** Props for `ShareLinkReader`. */
export interface ShareLinkReaderProps {
  /** Lab store to update; defaults to the shared Galileo `labStore`. */
  store?: LabStore;
}

/** Invisible component that applies `#/galileo?...` choices to `store` without rewriting the URL. */
export function ShareLinkReader({ store = labStore }: ShareLinkReaderProps): null {
  useEffect(() => {
    const applyFromHash = () => {
      const hash = window.location.hash;
      if (parseRoute(hash)?.page !== 'galileo') return;
      const { query } = splitHash(hash);
      const choices = readLink(query);
      if (Object.keys(choices).length === 0) return;
      applyLink(store, { ...startChoices(), ...choices });
    };

    applyFromHash();
    window.addEventListener('hashchange', applyFromHash);
    return () => window.removeEventListener('hashchange', applyFromHash);
  }, [store]);

  return null;
}
