import assert from 'node:assert/strict';
import test from 'node:test';
import {
  STAGE_HEIGHT,
  STAGE_WIDTH,
  clientDeltaToStageDelta,
  computeStageScale,
} from './stageScale';

test('skala 1920x1080 menghasilkan faktor 1', () => {
  assert.equal(computeStageScale(STAGE_WIDTH, STAGE_HEIGHT), 1);
});

test('skala 1280x720 menghasilkan faktor tepat 2/3', () => {
  const scale = computeStageScale(1280, 720);
  assert.ok(Math.abs(scale - 1280 / 1920) < 1e-9);
  assert.equal(Math.round(STAGE_WIDTH * scale), 1280);
  assert.equal(Math.round(STAGE_HEIGHT * scale), 720);
});

test('skala layar tidak 16:9 mengikuti sisi terkecil agar tidak terpotong', () => {
  // 1440x900 -> 1440/1920 = 0.75, 900/1080 = 0.8333 -> pakai 0.75
  assert.equal(computeStageScale(1440, 900), 0.75);
  // Layar sangat lebar 2560x1080 -> 1080/1080 = 1
  assert.equal(computeStageScale(2560, 1080), 1);
});

test('nilai viewport tidak valid dikembalikan ke skala aman 1', () => {
  assert.equal(computeStageScale(0, 720), 1);
  assert.equal(computeStageScale(1280, -10), 1);
  assert.equal(computeStageScale(Number.NaN, 1080), 1);
});

test('konversi delta layar ke delta kanvas memperhitungkan skala', () => {
  const d = clientDeltaToStageDelta(60, 30, 0.5);
  assert.deepEqual(d, {x: 120, y: 60});
});
