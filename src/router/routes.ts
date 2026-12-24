/**
 * The addresses of the site. They live in the URL hash, so shared links work on GitHub Pages without a server.
 */

/** Id of every experiment that has a page. */
export const EXPERIMENTS = ['galileo', 'eratosthenes'] as const;
export type ExperimentId = (typeof EXPERIMENTS)[number];

/** A place in the site. */
export interface Route {
  page: 'home' | ExperimentId;
}

/** Reads a URL hash. Returns null when no page has that address. */
export function parseRoute(hash: string): Route | null {
  if (hash === '' || hash === '#' || hash === '#/') return { page: 'home' };
  const id = /^#\/([a-z]+)\/?$/.exec(hash)?.[1];
  const page = EXPERIMENTS.find((experiment) => experiment === id);
  return page ? { page } : null;
}

/** Returns the hash of a route, ready to use as a link's `href`. */
export function formatRoute(route: Route): string {
  return route.page === 'home' ? '#/' : `#/${route.page}`;
}
