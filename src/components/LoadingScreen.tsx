import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AUTOPLAY_FALLBACK_MS,
  computeMaxWatchdogMs,
  DEFAULT_LOADING_VIDEO_SRC,
  DEFAULT_MAX_DURATION_MS,
  FADE_OUT_DURATION_MS,
  LoadingPhase,
  resolveVideoSource,
  START_WATCHDOG_MS,
} from '../utils/loadingScreen';

interface LoadingScreenProps {
  src?: string;
  onComplete?: () => void;
}

export function LoadingScreen({
  src = DEFAULT_LOADING_VIDEO_SRC,
  onComplete,
}: LoadingScreenProps) {
  const [phase, setPhase] = useState<LoadingPhase>('playing');
  const videoRef = useRef<HTMLVideoElement>(null);
  const fadeTimerRef = useRef<number | null>(null);
  const startWatchdogRef = useRef<number | null>(null);
  const maxWatchdogRef = useRef<number | null>(null);
  const fallbackTimerRef = useRef<number | null>(null);
  const startedFadeRef = useRef(false);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const clearAllTimers = useCallback(() => {
    if (fadeTimerRef.current !== null) {
      window.clearTimeout(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }
    if (startWatchdogRef.current !== null) {
      window.clearTimeout(startWatchdogRef.current);
      startWatchdogRef.current = null;
    }
    if (maxWatchdogRef.current !== null) {
      window.clearTimeout(maxWatchdogRef.current);
      maxWatchdogRef.current = null;
    }
    if (fallbackTimerRef.current !== null) {
      window.clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
  }, []);

  const beginFadeOut = useCallback(() => {
    if (startedFadeRef.current) return;
    startedFadeRef.current = true;

    if (startWatchdogRef.current !== null) {
      window.clearTimeout(startWatchdogRef.current);
      startWatchdogRef.current = null;
    }
    if (maxWatchdogRef.current !== null) {
      window.clearTimeout(maxWatchdogRef.current);
      maxWatchdogRef.current = null;
    }
    if (fallbackTimerRef.current !== null) {
      window.clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }

    setPhase('fading');
    fadeTimerRef.current = window.setTimeout(() => {
      fadeTimerRef.current = null;
      setPhase('done');
      onCompleteRef.current?.();
    }, FADE_OUT_DURATION_MS);
  }, []);

  // Lock page scrolling while the full-screen video overlay is actively playing.
  useEffect(() => {
    if (phase === 'done') return;
    const prevOverflow = document.body.style.overflow;
    if (phase === 'playing') {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = prevOverflow;
    }
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [phase]);

  // Attach video lifecycle listeners, trigger muted autoplay, and guard with fallback timers.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) {
      beginFadeOut();
      return;
    }

    // Ensure muted properties are set directly on the DOM node before play() for strict mobile policies.
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;

    const armMaxWatchdog = (durationSeconds: number) => {
      if (startedFadeRef.current) return;
      if (maxWatchdogRef.current !== null) {
        window.clearTimeout(maxWatchdogRef.current);
      }
      const timeoutMs = computeMaxWatchdogMs(durationSeconds);
      maxWatchdogRef.current = window.setTimeout(() => {
        beginFadeOut();
      }, timeoutMs);
    };

    const handleLoadedMetadata = () => {
      armMaxWatchdog(video.duration);
    };

    const handlePlaying = () => {
      if (startWatchdogRef.current !== null) {
        window.clearTimeout(startWatchdogRef.current);
        startWatchdogRef.current = null;
      }
      if (fallbackTimerRef.current !== null) {
        window.clearTimeout(fallbackTimerRef.current);
        fallbackTimerRef.current = null;
      }
      armMaxWatchdog(video.duration);
    };

    const handleEnded = () => {
      beginFadeOut();
    };

    const handleError = () => {
      beginFadeOut();
    };

    video.addEventListener('loadedmetadata', handleLoadedMetadata);
    video.addEventListener('playing', handlePlaying);
    video.addEventListener('ended', handleEnded);
    video.addEventListener('error', handleError);

    // Watchdog if the video never starts playing (e.g., slow network or decode error).
    startWatchdogRef.current = window.setTimeout(() => {
      if (video.paused || video.readyState < 2) {
        beginFadeOut();
      }
    }, START_WATCHDOG_MS);

    // Hard ceiling safety timer if metadata never arrives.
    maxWatchdogRef.current = window.setTimeout(() => {
      beginFadeOut();
    }, DEFAULT_MAX_DURATION_MS);

    const playPromise = video.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        // Autoplay was blocked (e.g., strict power-saving policy). Gracefully reveal the site.
        if (!startedFadeRef.current && fallbackTimerRef.current === null) {
          fallbackTimerRef.current = window.setTimeout(() => {
            beginFadeOut();
          }, AUTOPLAY_FALLBACK_MS);
        }
      });
    }

    return () => {
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
      video.removeEventListener('playing', handlePlaying);
      video.removeEventListener('ended', handleEnded);
      video.removeEventListener('error', handleError);
      clearAllTimers();
    };
  }, [beginFadeOut, clearAllTimers]);

  if (phase === 'done') {
    return null;
  }

  const videoSrc = resolveVideoSource(src);
  const isFading = phase === 'fading';

  return (
    <div
      data-testid="loading-screen"
      data-phase={phase}
      role="status"
      aria-label="ZAAFAR MART loading"
      aria-hidden={isFading}
      className={`fixed inset-0 z-[9999] w-screen h-dvh min-h-screen flex items-center justify-center overflow-hidden cream-splash-bg transition-opacity duration-700 ease-out ${
        isFading ? 'opacity-0 pointer-events-none' : 'opacity-100 pointer-events-auto'
      }`}
    >
      <video
        ref={videoRef}
        data-testid="loading-screen-video"
        src={videoSrc}
        autoPlay
        muted
        playsInline
        preload="auto"
        tabIndex={-1}
        aria-hidden="true"
        className="w-full h-full object-contain select-none"
      />
    </div>
  );
}
