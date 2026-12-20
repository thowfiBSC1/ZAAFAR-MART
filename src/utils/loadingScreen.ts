export const DEFAULT_LOADING_VIDEO_SRC = '/assets/aistudio/lv_0_20261220214433_d55cd937.mp4';
export const FADE_OUT_DURATION_MS = 700;
export const START_WATCHDOG_MS = 3500;
export const AUTOPLAY_FALLBACK_MS = 800;
export const DEFAULT_MAX_DURATION_MS = 8000;
export const END_GRACE_BUFFER_MS = 2500;

export type LoadingPhase = 'playing' | 'fading' | 'done';

/**
 * Computes a safe maximum watchdog timeout from the video's reported duration
 * so the full video plays normally while ensuring visitors are never stuck.
 */
export function computeMaxWatchdogMs(
  durationSeconds: number,
  fallbackMaxMs: number = DEFAULT_MAX_DURATION_MS,
  bufferMs: number = END_GRACE_BUFFER_MS
): number {
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) {
    return fallbackMaxMs;
  }
  const durationMs = Math.ceil(durationSeconds * 1000);
  // Clamp ceiling to 20s so corrupt metadata cannot stall the splash screen.
  return Math.min(Math.max(durationMs + bufferMs, 3000), 20000);
}

/**
 * Normalizes the video source string to prevent empty or unsafe URLs.
 */
export function resolveVideoSource(src?: string): string {
  const trimmed = (src ?? '').trim();
  if (!trimmed) {
    return DEFAULT_LOADING_VIDEO_SRC;
  }
  if (trimmed.startsWith('/') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  return DEFAULT_LOADING_VIDEO_SRC;
}
