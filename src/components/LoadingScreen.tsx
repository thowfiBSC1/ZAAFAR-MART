import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AUTOPLAY_FALLBACK_MS,
  computeMaxWatchdogMs,
  DEFAULT_MAX_DURATION_MS,
  FADE_OUT_DURATION_MS,
  LoadingPhase,
  MOBILE_BREAKPOINT_QUERY,
  pickLoadingVideoSrc,
  resolveVideoSource,
  START_WATCHDOG_MS,
} from '../utils/loadingScreen';

interface LoadingScreenProps {
  desktopSrc?: string;
  mobileSrc?: string;
  onComplete?: () => void;
}

function detectIsMobile(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia(MOBILE_BREAKPOINT_QUERY).matches;
}

export function LoadingScreen({ desktopSrc, mobileSrc, onComplete }: LoadingScreenProps) {
  // Determine viewport once on mount so only the active video asset is ever fetched (lazy-loading the unused one).
  const [isMobile] = useState<boolean>(detectIsMobile);
  const [phase, setPhase] = useState<LoadingPhase>('playing');

  const activeSrc = resolveVideoSource(
    isMobile ? mobileSrc ?? pickLoadingVideoSrc(true) : desktopSrc ?? pickLoadingVideoSrc(false)
  );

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

  useEffect(() => {
    const video = videoRef.current;
    if (!video) {
      beginFadeOut();
      return;
    }

    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;

    const armMaxWatchdog = (durationSeconds: number) => {
      if (startedFadeRef.current) return;
      if (maxWatchdogRef.current !== null) {
        window.clearTimeout(maxWatchdogRef.current);
      }
      maxWatchdogRef.current = window.setTimeout(() => {
        beginFadeOut();
      }, computeMaxWatchdogMs(durationSeconds));
    };

    const handleLoadedMetadata = () => armMaxWatchdog(video.duration);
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
    const handleEnded = () => beginFadeOut();
    const handleError = () => beginFadeOut();

    video.addEventListener('loadedmetadata', handleLoadedMetadata);
    video.addEventListener('playing', handlePlaying);
    video.addEventListener('ended', handleEnded);
    video.addEventListener('error', handleError);

    startWatchdogRef.current = window.setTimeout(() => {
      if (video.paused || video.readyState < 2) {
        beginFadeOut();
      }
    }, START_WATCHDOG_MS);

    maxWatchdogRef.current = window.setTimeout(() => {
      beginFadeOut();
    }, DEFAULT_MAX_DURATION_MS);

    const playPromise = video.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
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

  const isFading = phase === 'fading';
  const splashBgClass = isMobile ? 'cream-splash-mobile' : 'cream-splash-desktop';

  return (
    <div
      data-testid="loading-screen"
      data-phase={phase}
      data-variant={isMobile ? 'mobile' : 'desktop'}
      role="status"
      aria-label="ZAAFAR MART loading"
      aria-hidden={isFading}
      className={`fixed inset-0 z-[9999] w-screen h-dvh min-h-screen flex items-center justify-center overflow-hidden ${splashBgClass} transition-opacity duration-700 ease-out ${
        isFading ? 'opacity-0 pointer-events-none' : 'opacity-100 pointer-events-auto'
      }`}
    >
      <video
        ref={videoRef}
        data-testid="loading-screen-video"
        src={activeSrc}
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
