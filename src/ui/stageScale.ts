export const STAGE_WIDTH = 1920;
export const STAGE_HEIGHT = 1080;

export interface StagePoint {
  x: number;
  y: number;
}

/**
 * Menghitung faktor skala tunggal agar kanvas 1920x1080 muat utuh
 * di dalam layar tanpa memotong isi dan tanpa memunculkan gulir.
 */
export function computeStageScale(viewportWidth: number, viewportHeight: number): number {
  if (
    !Number.isFinite(viewportWidth) ||
    !Number.isFinite(viewportHeight) ||
    viewportWidth <= 0 ||
    viewportHeight <= 0
  ) {
    return 1;
  }
  return Math.min(viewportWidth / STAGE_WIDTH, viewportHeight / STAGE_HEIGHT);
}

/**
 * Mengonversi perpindahan piksel layar (clientX/clientY) ke koordinat kanvas 1920x1080.
 */
export function clientDeltaToStageDelta(
  deltaX: number,
  deltaY: number,
  scale: number,
): StagePoint {
  const safeScale = Number.isFinite(scale) && scale > 0 ? scale : 1;
  return {
    x: deltaX / safeScale,
    y: deltaY / safeScale,
  };
}
