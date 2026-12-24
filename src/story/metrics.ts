/** Sizes of the story frame: the one source for the CSS of the page and for the camera that makes room for it. */

/** Width of the panel on wide windows. */
export const STORY_WIDTH_PX = 372;
/** Height of the folded sheet on narrow or low windows. */
export const STORY_STRIP_PX = 52;
/** Share of the window height covered by the open sheet. */
export const STORY_SHEET_SHARE = 0.52;

/** Narrowest and lowest window that still has room for the panel beside the scene. */
const PANEL_MIN_WIDTH_PX = 1000;
const PANEL_MIN_HEIGHT_PX = 560;

/** 'panel' beside the scene when there is room, otherwise 'sheet' from below. */
export function storyLayout({ width, height }: { width: number; height: number }): 'panel' | 'sheet' {
  return width >= PANEL_MIN_WIDTH_PX && height >= PANEL_MIN_HEIGHT_PX ? 'panel' : 'sheet';
}
