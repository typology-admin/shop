/**
 * Viewport-sized Konva stage backing-store math.
 *
 * iOS Safari silently drops a <canvas> whose backing store exceeds ~16.7M
 * pixels (4096²) or a side around 4096–8192 CSS*DPR pixels. The public board
 * previously sized one Stage to `stageHeight * loopCopies` (a 8000px canvas
 * world × 3 copies), which at phone DPR blew past both limits.
 */

/** Historical iOS Safari max canvas area (4096²). Stay well under this. */
export const CANVAS_MAX_AREA_PX = 16_777_216;
/** Conservative max side; older iOS devices reject canvases above ~4096px. */
export const CANVAS_MAX_SIDE_PX = 4096;
/** Headroom under the area cap so a scene canvas + hit canvas still fit. */
export const CANVAS_SAFE_AREA_PX = 12_000_000;

export type StageBackingStore = {
  cssWidth: number;
  cssHeight: number;
  pixelRatio: number;
  width: number;
  height: number;
  area: number;
};

function finitePositive(value: number, fallback: number): number {
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

/** CSS pixel size of the on-screen Konva stage (one viewport, not the loop). */
export function viewportStageCssSize(
  viewportWidth: number,
  viewportHeight: number,
): { width: number; height: number } {
  return {
    width: Math.max(1, Math.round(finitePositive(viewportWidth, 1))),
    height: Math.max(1, Math.round(finitePositive(viewportHeight, 1))),
  };
}

/**
 * Pixel ratio that keeps `css * ratio` under iOS Safari canvas limits.
 * May drop below 1 on extremely large viewports so the backing store still fits.
 */
export function stagePixelRatio(
  cssWidth: number,
  cssHeight: number,
  devicePixelRatio: number,
  maxSide = CANVAS_MAX_SIDE_PX,
  maxArea = CANVAS_SAFE_AREA_PX,
): number {
  const dpr = finitePositive(devicePixelRatio, 1);
  const width = finitePositive(cssWidth, 1);
  const height = finitePositive(cssHeight, 1);
  const bySide = Math.min(maxSide / width, maxSide / height);
  const byArea = Math.sqrt(maxArea / (width * height));
  const ratio = Math.min(dpr, bySide, byArea);
  return Math.max(0.5, ratio);
}

export function stageBackingStore(
  cssWidth: number,
  cssHeight: number,
  pixelRatio: number,
): StageBackingStore {
  const width = Math.max(1, Math.round(cssWidth * pixelRatio));
  const height = Math.max(1, Math.round(cssHeight * pixelRatio));
  return {
    cssWidth,
    cssHeight,
    pixelRatio,
    width,
    height,
    area: width * height,
  };
}

export function viewportStageBacking(
  viewportWidth: number,
  viewportHeight: number,
  devicePixelRatio: number,
): StageBackingStore {
  const css = viewportStageCssSize(viewportWidth, viewportHeight);
  const pixelRatio = stagePixelRatio(css.width, css.height, devicePixelRatio);
  return stageBackingStore(css.width, css.height, pixelRatio);
}

/** Previous (broken) public-board canvas: one bitmap for every loop copy. */
export function fullBoardStageBacking(
  viewportWidth: number,
  stageHeight: number,
  copies: number,
  devicePixelRatio: number,
): StageBackingStore {
  const cssWidth = Math.max(1, Math.round(finitePositive(viewportWidth, 1)));
  const cssHeight = Math.max(
    1,
    Math.round(finitePositive(stageHeight, 1) * Math.max(1, copies)),
  );
  const pixelRatio = finitePositive(devicePixelRatio, 1);
  return stageBackingStore(cssWidth, cssHeight, pixelRatio);
}

export function backingWithinIosLimits(store: StageBackingStore): boolean {
  return (
    store.width <= CANVAS_MAX_SIDE_PX &&
    store.height <= CANVAS_MAX_SIDE_PX &&
    store.area <= CANVAS_SAFE_AREA_PX
  );
}
