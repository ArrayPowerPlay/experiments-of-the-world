/**
 * Public exports for Young's double-slit wave shaders, ripple field, parchment viewing screen,
 * and spectral colour conversion utilities.
 */
export { PatternScreen, type PatternScreenProps } from './PatternScreen';
export {
  DEFAULT_YOUNG_SETUP,
  rgbToHex,
  WARM_WHITE_RGB,
  wavelengthToRgb,
  type Rgb,
} from './spectrum';
export { WaveField, type WaveFieldProps } from './WaveField';
