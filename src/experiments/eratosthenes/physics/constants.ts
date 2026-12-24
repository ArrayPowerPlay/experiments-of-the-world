/**
 * Historical and modern reference constants for Eratosthenes' measurement of Earth,
 * plus the helper to convert stadia to kilometres.
 */

/**
 * Historical distance between Syene and Alexandria used by Eratosthenes, in stadia.
 * - Pliny the Elder, Natural History, book II (https://www.attalus.org/translate/pliny_hn2c.html):
 *   reports "the town of Syene, 5000 stades South of Alexandria" and gives Eratosthenes' circumference as "252,000 stades".
 * - MacTutor, Eratosthenes (https://mathshistory.st-andrews.ac.uk/Biographies/Eratosthenes/):
 *   gives the circumference as "250,000 stadia" and the shadow angle as "7° 12'".
 * - Wikipedia, History of geodesy (https://en.wikipedia.org/wiki/History_of_geodesy):
 *   summarises Cleomedes as assuming "5,000 stadia" and "7.2°, or 1/50th the circumference of a circle" -> "250,000 stadia".
 * (Cleomedes' original text was not opened directly.)
 */
export const DISTANCE_STADIA = 5000;

/**
 * Two common modern estimates for the length of one ancient stadion, in metres.
 * - `short`: 157.5 m, giving 39,375 km for 250,000 stadia.
 *   Wikipedia, History of geodesy (https://en.wikipedia.org/wiki/History_of_geodesy):
 *   "Since 1 Egyptian stadium is equal to 157.5 metres, the result is 39,375 km".
 *   (Wikipedia, Stadion (unit) also lists an itinerary stade of 157 m and Firsov's average of about 157.7 m.)
 * - `long`: 185 m, giving 46,250 km for 250,000 stadia.
 *   Wikipedia, Stadion (unit) (https://en.wikipedia.org/wiki/Stadion_(unit)):
 *   "a convergence around the 185 metres (607 ft) length of an Attic stade"; table lists "Ptolemaic or Attic" = 185 m
 *   (separate from Olympic = 192 m).
 * Because the exact stadion length Eratosthenes used is uncertain, we keep both bounds.
 */
export const STADION_M = {
  short: 157.5,
  long: 185,
} as const;

/**
 * Earth's polar (meridional) circumference in kilometres.
 * Wikipedia, Earth's circumference (https://en.wikipedia.org/wiki/Earth%27s_circumference):
 * "The polar circumference equals 40,007.863 km (24,859.734 mi)".
 */
export const REAL_CIRCUMFERENCE_KM = 40007.863;

/**
 * Smallest usable shadow-angle difference in degrees before estimating Earth's
 * circumference or a flat-Earth sun height. Below 0.01° (36 arcseconds), the angle
 * is far smaller than naked-eye gnomon precision and magnification of rounding error
 * makes any resulting distance meaningless (at 800 km, 0.01° yields 28 800 000 km).
 */
export const MIN_ANGLE_DIFF_DEG = 0.01;

/** Converts a distance given in ancient stadia to kilometres using the chosen stadion length in metres. */
export function stadiaToKm(stadia: number, metresPerStadion: number): number {
  return (stadia * metresPerStadion) / 1000;
}
