/**
 * Public exports for the Young double-slit lantern and adjustable slit-plate hardware.
 */
export { LightSource, type LightSourceProps } from './LightSource';
export { SlitPlate, type SlitPlateProps } from './SlitPlate';
export {
  SLIT_HAND_LAYOUT,
  knobAngleFromSeparation,
  knobWorldPos,
  lightHexFromNm,
  plateLeafBounds,
  shutterWorldPos,
  slitZPositions,
  type LeafSpan,
  type SlitHoverTarget,
} from './slitLayout';
