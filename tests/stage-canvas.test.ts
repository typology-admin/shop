import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boardScale } from '../src/lib/canvas.ts';
import {
  backingWithinIosLimits,
  CANVAS_MAX_SIDE_PX,
  CANVAS_SAFE_AREA_PX,
  fullBoardStageBacking,
  viewportStageBacking,
} from '../src/lib/stageCanvas.ts';
import {
  initialBandSettled,
  itemIdsFromNearKeys,
} from '../src/lib/imageProgress.ts';
import {
  DEFAULT_MOBILE_ZOOM,
  MIN_CANVAS_HEIGHT,
  PUBLIC_BOARD_COPIES,
} from '../shared/constants.ts';

test('itemIdsFromNearKeys extracts unique ids from copy-prefixed keys', () => {
  const ids = itemIdsFromNearKeys(['0:aaa', '1:aaa', '1:bbb', '2:ccc']);
  assert.deepEqual([...ids].sort(), ['aaa', 'bbb', 'ccc']);
});

test('initialBandSettled counts failed loads as settled', () => {
  const ids = new Set(['a', 'b']);
  assert.equal(initialBandSettled(ids, {}), false);
  assert.equal(initialBandSettled(ids, { a: true }), false);
  assert.equal(initialBandSettled(ids, { a: true, b: false }), true);
});

test('legacy full-board canvas exceeds iOS limits on iPhone 14 @ 3x', () => {
  const viewportWidth = 390;
  const dpr = 3;
  const zoom = DEFAULT_MOBILE_ZOOM;
  // Production boards are at least MIN_CANVAS_HEIGHT (8000) canvas units.
  const stageHeight = MIN_CANVAS_HEIGHT * boardScale(viewportWidth, zoom);
  const legacy = fullBoardStageBacking(
    viewportWidth,
    stageHeight,
    PUBLIC_BOARD_COPIES,
    dpr,
  );
  assert.ok(
    legacy.height > CANVAS_MAX_SIDE_PX || legacy.area > CANVAS_SAFE_AREA_PX,
    `expected legacy backing to exceed iOS limits, got ${legacy.width}×${legacy.height} area=${legacy.area}`,
  );
});

test('viewport stage stays under iOS limits on iPhone (390×844 @ 3x)', () => {
  const store = viewportStageBacking(390, 844, 3);
  assert.equal(store.cssWidth, 390);
  assert.equal(store.cssHeight, 844);
  assert.equal(store.width, 1170);
  assert.equal(store.height, 2532);
  assert.equal(store.area, 1170 * 2532);
  assert.ok(backingWithinIosLimits(store));
  assert.ok(store.width < CANVAS_MAX_SIDE_PX);
  assert.ok(store.height < CANVAS_MAX_SIDE_PX);
  assert.ok(store.area < CANVAS_SAFE_AREA_PX);
});

test('viewport stage stays under iOS limits on desktop (1440×900 @ 2x)', () => {
  const store = viewportStageBacking(1440, 900, 2);
  assert.equal(store.width, 2880);
  assert.equal(store.height, 1800);
  assert.ok(backingWithinIosLimits(store));
});

test('viewport stage stays under iOS limits on desktop (1920×1080 @ 2x)', () => {
  const store = viewportStageBacking(1920, 1080, 2);
  assert.ok(store.width <= CANVAS_MAX_SIDE_PX, `width ${store.width}`);
  assert.ok(store.height <= CANVAS_MAX_SIDE_PX, `height ${store.height}`);
  assert.ok(store.area <= CANVAS_SAFE_AREA_PX, `area ${store.area}`);
  assert.ok(backingWithinIosLimits(store));
});

test('wide desktop @ 2x caps pixel ratio instead of exceeding 4096px side', () => {
  const store = viewportStageBacking(2560, 1440, 2);
  assert.ok(store.width <= CANVAS_MAX_SIDE_PX, `width ${store.width}`);
  assert.ok(store.height <= CANVAS_MAX_SIDE_PX, `height ${store.height}`);
  assert.ok(store.area <= CANVAS_SAFE_AREA_PX, `area ${store.area}`);
  assert.ok(backingWithinIosLimits(store));
});
