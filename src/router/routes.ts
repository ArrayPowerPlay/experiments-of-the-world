/**
 * The addresses of the site. They live in the URL hash, so shared links work on GitHub Pages without a server.
 */

/** Id of every experiment that has a page. */
export const EXPERIMENTS = ['galileo', 'eratosthenes', 'newton', 'young', 'mendel', 'rutherford'] as const;
export type ExperimentId = (typeof EXPERIMENTS)[number];

/** A place in the site. */
export interface Route {
  page: 'home' | ExperimentId;
}

/** Splits a URL hash into its path and query string (without the leading `?`). */
export function splitHash(hash: string): { path: string; query: string } {
  const mark = hash.indexOf('?');
  if (mark === -1) return { path: hash, query: '' };
  return { path: hash.slice(0, mark), query: hash.slice(mark + 1) };
}

/** Reads a URL hash, ignoring any query string. Returns null when no page has that address. */
export function parseRoute(hash: string): Route | null {
  const { path } = splitHash(hash);
  if (path === '' || path === '#' || path === '#/') return { page: 'home' };
  const id = /^#\/([a-z]+)\/?$/.exec(path)?.[1];
  const page = EXPERIMENTS.find((experiment) => experiment === id);
  return page ? { page } : null;
}

/** Returns the hash of a route, ready to use as a link's `href`. */
export function formatRoute(route: Route): string {
  return route.page === 'home' ? '#/' : `#/${route.page}`;
}
