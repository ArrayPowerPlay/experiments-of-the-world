/** Public face of the Galileo physics: pure functions and data, no React and no Three.js. */
export { DEFAULT_TUNING, EARTH, OBJECTS, WORLDS, objectOf } from './objects';
export { fallDistance, fallSpeed, fallTime, terminalSpeed } from './fall';
export { momentAt } from './momentAt';
export { imaginedFallTime, imaginedMomentAt } from './imagined';
