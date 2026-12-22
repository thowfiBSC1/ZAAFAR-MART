import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeMaxWatchdogMs,
  DEFAULT_MAX_DURATION_MS,
  DESKTOP_LOADING_VIDEO_SRC,
  MOBILE_LOADING_VIDEO_SRC,
  pickLoadingVideoSrc,
  resolveVideoSource,
} from './loadingScreen';

test('pickLoadingVideoSrc returns desktop vs mobile video source correctly', () => {
  assert.equal(pickLoadingVideoSrc(true), MOBILE_LOADING_VIDEO_SRC);
  assert.equal(pickLoadingVideoSrc(false), DESKTOP_LOADING_VIDEO_SRC);
});

test('computeMaxWatchdogMs uses buffer for normal 3-second intro video', () => {
  assert.equal(computeMaxWatchdogMs(3), 5500);
});

test('computeMaxWatchdogMs falls back for NaN, Infinity, zero, or negative durations', () => {
  assert.equal(computeMaxWatchdogMs(Number.NaN), DEFAULT_MAX_DURATION_MS);
  assert.equal(computeMaxWatchdogMs(Number.POSITIVE_INFINITY), DEFAULT_MAX_DURATION_MS);
  assert.equal(computeMaxWatchdogMs(0), DEFAULT_MAX_DURATION_MS);
  assert.equal(computeMaxWatchdogMs(-2), DEFAULT_MAX_DURATION_MS);
});

test('computeMaxWatchdogMs enforces sane floor and ceiling bounds', () => {
  assert.equal(computeMaxWatchdogMs(0.1), 3000);
  assert.equal(computeMaxWatchdogMs(120), 20000);
});

test('resolveVideoSource accepts relative root paths and https URLs, rejects empty/unsafe values', () => {
  assert.equal(resolveVideoSource(), DESKTOP_LOADING_VIDEO_SRC);
  assert.equal(resolveVideoSource('   '), DESKTOP_LOADING_VIDEO_SRC);
  assert.equal(resolveVideoSource('/assets/custom.mp4'), '/assets/custom.mp4');
  assert.equal(resolveVideoSource('https://cdn.example.com/intro.mp4'), 'https://cdn.example.com/intro.mp4');
  assert.equal(resolveVideoSource('javascript:alert(1)'), DESKTOP_LOADING_VIDEO_SRC);
});
