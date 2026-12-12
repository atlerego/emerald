import { useCallback, useEffect, useState, type RefObject } from 'react';

interface WebKitDocument extends Document {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
}

interface WebKitElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

function getFullscreenElement(): Element | null {
  const doc = document as WebKitDocument;
  return doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
}

function canUseNativeFullscreen(el: HTMLElement | null): boolean {
  if (!el) return false;
  const webkitEl = el as WebKitElement;
  return (
    typeof el.requestFullscreen === 'function' ||
    typeof webkitEl.webkitRequestFullscreen === 'function'
  );
}

function readIsPortrait(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(orientation: portrait)').matches;
}

export function useFullscreen(targetRef: RefObject<HTMLDivElement | null>) {
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const [isFakeFullscreen, setIsFakeFullscreen] = useState(false);
  const [isManualRotate, setIsManualRotate] = useState(false);
  const [isPortrait, setIsPortrait] = useState(readIsPortrait);

  // Track device orientation live so iPhone fullscreen adapts cleanly when rotated sideways
  useEffect(() => {
    const media = window.matchMedia('(orientation: portrait)');
    const onChange = (event: MediaQueryListEvent) => setIsPortrait(event.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  // Sync with browser fullscreen events (ESC key, Android back gesture, etc.)
  useEffect(() => {
    const onFullscreenChange = () => {
      const active = Boolean(getFullscreenElement());
      setIsNativeFullscreen(active);
      if (!active) {
        setIsManualRotate(false);
      }
    };

    document.addEventListener('fullscreenchange', onFullscreenChange);
    document.addEventListener('webkitfullscreenchange', onFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', onFullscreenChange);
    };
  }, []);

  // Lock background page scroll and allow ESC to exit during iOS fake fullscreen
  useEffect(() => {
    if (!isFakeFullscreen) return;

    const scrollY = window.scrollY;
    const { body } = document;
    const prev = {
      position: body.style.position,
      top: body.style.top,
      left: body.style.left,
      right: body.style.right,
      overflow: body.style.overflow,
    };

    body.style.position = 'fixed';
    body.style.top = `-${scrollY}px`;
    body.style.left = '0';
    body.style.right = '0';
    body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsFakeFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      body.style.position = prev.position;
      body.style.top = prev.top;
      body.style.left = prev.left;
      body.style.right = prev.right;
      body.style.overflow = prev.overflow;
      window.scrollTo(0, scrollY);
    };
  }, [isFakeFullscreen]);

  const toggleFullscreen = useCallback(async () => {
    const el = targetRef.current as WebKitElement | null;
    const doc = document as WebKitDocument;

    if (isFakeFullscreen) {
      setIsFakeFullscreen(false);
      return;
    }

    if (getFullscreenElement()) {
      screen.orientation?.unlock?.();
      setIsManualRotate(false);
      if (doc.exitFullscreen) {
        await doc.exitFullscreen();
      } else {
        await doc.webkitExitFullscreen?.();
      }
      return;
    }

    // iPhone Safari has no Fullscreen API for non-<video> elements
    if (!canUseNativeFullscreen(el)) {
      setIsFakeFullscreen(true);
      return;
    }

    try {
      if (el?.requestFullscreen) {
        await el.requestFullscreen();
      } else {
        await el?.webkitRequestFullscreen?.();
      }

      // On Android portrait phones, lock hardware orientation to landscape; otherwise rotate only if portrait
      if (typeof screen.orientation?.lock === 'function') {
        await screen.orientation.lock('landscape').catch(() => {
          if (readIsPortrait()) setIsManualRotate(true);
        });
      } else if (readIsPortrait()) {
        setIsManualRotate(true);
      }
    } catch {
      // Fallback for webviews or browsers that reject native fullscreen
      setIsFakeFullscreen(true);
    }
  }, [isFakeFullscreen, targetRef]);

  const isFullscreen = isNativeFullscreen || isFakeFullscreen;
  const isRotated = (isFakeFullscreen || isManualRotate) && isPortrait;

  return {
    isFullscreen,
    isFakeFullscreen,
    isManualRotate,
    isRotated,
    toggleFullscreen,
  };
}
