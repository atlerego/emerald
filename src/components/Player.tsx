import { useCallback, useEffect, useRef, useState, type PointerEvent, type RefObject } from 'react';
import { formatSpeed, SPEED_OPTIONS, type PlaybackSpeed } from '../hooks/usePlayback';
import { isImageReady, loadImage } from '../imageCache';
import type { ImageFrame, ViewMode } from '../types';
import { Scrubber } from './Scrubber';

const AUTO_HIDE_MS = 2500;
const SCRUB_COALESCE_MS = 45;

interface PlayerProps {
  playerRef: RefObject<HTMLDivElement | null>;
  currentFrame?: ImageFrame;
  currentIndex: number;
  frameCount: number;
  viewMode: ViewMode;
  isLoading: boolean;
  error: string | null;
  isPlaying: boolean;
  isAtEnd: boolean;
  speed: PlaybackSpeed;
  isFullscreen: boolean;
  isFakeFullscreen: boolean;
  isManualRotate: boolean;
  isRotated: boolean;
  canStepPrevDay: boolean;
  canStepNextDay: boolean;
  onSeek: (index: number) => void;
  onTogglePlay: () => void;
  onStepDay: (delta: -1 | 1) => void;
  onGoToLatest: () => void;
  onSpeedChange: (speed: PlaybackSpeed) => void;
  onToggleFullscreen: () => void;
}

export function Player({
  playerRef,
  currentFrame,
  currentIndex,
  frameCount,
  viewMode,
  isLoading,
  error,
  isPlaying,
  isAtEnd,
  speed,
  isFullscreen,
  isFakeFullscreen,
  isManualRotate,
  isRotated,
  canStepPrevDay,
  canStepNextDay,
  onSeek,
  onTogglePlay,
  onStepDay,
  onGoToLatest,
  onSpeedChange,
  onToggleFullscreen,
}: PlayerProps) {
  const [showControls, setShowControls] = useState(true);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [renderedFrames, setRenderedFrames] = useState<{
    current: ImageFrame | null;
    previous: ImageFrame | null;
  }>({ current: null, previous: null });

  const hideTimerRef = useRef<number | null>(null);
  const playButtonRef = useRef<HTMLButtonElement | null>(null);
  const speedMenuRef = useRef<HTMLDivElement | null>(null);
  const lastPointerTypeRef = useRef<string>('mouse');
  const isMountedRef = useRef(true);
  const requestIdRef = useRef(0);
  const lastPaintedReqIdRef = useRef(0);
  const inFlightCountRef = useRef(0);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Decode the requested frame off-DOM before swapping so the previous frame stays painted
  useEffect(() => {
    if (!currentFrame) return;

    const reqId = requestIdRef.current + 1;
    requestIdRef.current = reqId;
    const frame = currentFrame;

    const commitFrame = () => {
      if (!isMountedRef.current || reqId <= lastPaintedReqIdRef.current) return;
      lastPaintedReqIdRef.current = reqId;
      setRenderedFrames((prev) =>
        prev.current?.url === frame.url ? prev : { previous: prev.current, current: frame }
      );
    };

    const startLoad = () => {
      inFlightCountRef.current += 1;
      void loadImage(frame.url)
        .then(commitFrame)
        .catch(() => undefined)
        .finally(() => {
          inFlightCountRef.current = Math.max(0, inFlightCountRef.current - 1);
        });
    };

    // Already decoded or idle: load/paint immediately. During rapid uncached scrubbing,
    // coalesce briefly so intermediate frames don't clog the network queue.
    if (isImageReady(frame.url) || inFlightCountRef.current === 0) {
      startLoad();
      return;
    }

    const timer = window.setTimeout(startLoad, SCRUB_COALESCE_MS);
    return () => window.clearTimeout(timer);
  }, [currentFrame]);

  const clearHideTimer = useCallback(() => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  const scheduleAutoHide = useCallback(() => {
    clearHideTimer();
    hideTimerRef.current = window.setTimeout(() => setShowControls(false), AUTO_HIDE_MS);
  }, [clearHideTimer]);

  const revealControls = useCallback(() => {
    setShowControls(true);
    if (isPlaying) {
      scheduleAutoHide();
    }
  }, [isPlaying, scheduleAutoHide]);

  // Auto-hide controls while playing
  useEffect(() => {
    clearHideTimer();
    if (isPlaying && !showSpeedMenu) {
      scheduleAutoHide();
    }
    return clearHideTimer;
  }, [isPlaying, showSpeedMenu, clearHideTimer, scheduleAutoHide]);

  // Close speed menu when clicking outside or pressing Escape
  useEffect(() => {
    if (!showSpeedMenu) return;

    const handlePointerDown = (event: globalThis.PointerEvent) => {
      if (!speedMenuRef.current?.contains(event.target as Node)) {
        setShowSpeedMenu(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowSpeedMenu(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [showSpeedMenu]);

  // Return focus to play button on mount and fullscreen transitions
  useEffect(() => {
    playButtonRef.current?.focus({ preventScroll: true });
  }, [isFullscreen]);

  const controlsVisible = !isPlaying || showControls || showSpeedMenu;

  function handleStagePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'mouse') {
      revealControls();
    }
  }

  function handleImagePointerDown(event: PointerEvent<HTMLImageElement>) {
    lastPointerTypeRef.current = event.pointerType;
  }

  function handleImageClick() {
    // On touch devices, tapping while controls are hidden reveals them instead of abruptly pausing
    if (lastPointerTypeRef.current === 'touch' && isPlaying && !controlsVisible) {
      revealControls();
      return;
    }
    onTogglePlay();
    revealControls();
  }

  const stageClass = isFakeFullscreen
    ? 'ios-fullscreen'
    : isManualRotate
      ? 'manual-rotate'
      : isFullscreen
        ? ''
        : 'rounded-xl';

  const counterLabel =
    frameCount > 0
      ? viewMode === 'daily'
        ? `Day ${currentIndex + 1} / ${frameCount}`
        : `${currentIndex + 1} / ${frameCount}`
      : '';

  const playIcon = isAtEnd ? 'replay' : isPlaying ? 'pause' : 'play_arrow';
  const playLabel = isAtEnd ? 'Replay' : isPlaying ? 'Pause' : 'Play';

  const isCurrentReady = currentFrame ? isImageReady(currentFrame.url) : false;
  const activeFrame = currentFrame
    ? isCurrentReady
      ? currentFrame
      : renderedFrames.current
    : null;
  const backdropFrame =
    activeFrame && isCurrentReady && renderedFrames.current?.url !== activeFrame.url
      ? renderedFrames.current
      : renderedFrames.previous;

  return (
    <div
      ref={playerRef}
      className={`relative w-full bg-black overflow-hidden shadow-2xl select-none ${stageClass}`}
      style={{ aspectRatio: isFullscreen ? 'auto' : '16/9' }}
      onPointerMove={handleStagePointerMove}
    >
      {/* Double-buffered frame display: keep previous decoded frame underneath during swaps */}
      {activeFrame ? (
        <>
          {backdropFrame && backdropFrame.url !== activeFrame.url && (
            <img
              src={backdropFrame.url}
              alt=""
              aria-hidden="true"
              decoding="sync"
              className="pointer-events-none absolute inset-0 w-full h-full object-contain"
            />
          )}
          <img
            src={activeFrame.url}
            alt={`Construction photo from ${activeFrame.displayDate} at ${activeFrame.time}`}
            decoding="sync"
            className="relative w-full h-full object-contain cursor-pointer"
            onPointerDown={handleImagePointerDown}
            onClick={handleImageClick}
          />
        </>
      ) : (
        <div className="w-full h-full flex items-center justify-center px-6 text-center text-sm text-gray-400">
          {error
            ? error
            : isLoading || currentFrame
              ? 'Loading timelapse…'
              : 'No photos available.'}
        </div>
      )}

      {/* Bottom gradient backdrop */}
      <div
        className={`pointer-events-none absolute inset-x-0 bottom-0 h-24 sm:h-32 bg-linear-to-t from-black/85 via-black/40 to-transparent transition-opacity duration-300 ${
          controlsVisible ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Controls overlay */}
      <div
        className={`fs-controls absolute inset-x-0 bottom-0 flex flex-col gap-0.5 sm:gap-1 transition-opacity duration-300 ${
          controlsVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        {/* Timestamp + frame counter */}
        <div className="flex items-baseline justify-between gap-3 text-white drop-shadow">
          <div className="text-sm sm:text-base font-semibold tracking-tight">
            {currentFrame ? (
              <>
                <span>{currentFrame.displayDate}</span>
                <span className="mx-1.5 text-emerald-400">·</span>
                <span className="tabular-nums text-gray-200">{currentFrame.time}</span>
              </>
            ) : (
              <span className="text-gray-400">—</span>
            )}
          </div>
          {counterLabel && (
            <span className="text-xs font-medium tabular-nums text-gray-300">{counterLabel}</span>
          )}
        </div>

        {/* Scrubber */}
        <Scrubber
          value={currentIndex}
          max={Math.max(0, frameCount - 1)}
          valueText={currentFrame ? `${currentFrame.displayDate} ${currentFrame.time}` : undefined}
          isRotated={isRotated}
          onChange={onSeek}
          onCommit={() => playButtonRef.current?.focus({ preventScroll: true })}
        />

        {/* Action row */}
        <div className="flex items-center justify-between">
          {/* Left: play + day navigation + latest */}
          <div className="flex items-center gap-1 sm:gap-2">
            <button
              ref={playButtonRef}
              type="button"
              onClick={onTogglePlay}
              disabled={frameCount <= 1}
              className="p-1.5 text-white hover:text-emerald-300 disabled:opacity-40 transition-colors focus:outline-none"
              title={playLabel}
              aria-label={playLabel}
            >
              <span className="material-symbols-outlined text-3xl leading-none block">
                {playIcon}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onStepDay(-1)}
              disabled={!canStepPrevDay}
              className="p-1.5 text-white hover:text-emerald-300 disabled:opacity-35 transition-colors focus:outline-none"
              title="Previous day (Shift+←)"
              aria-label="Previous day"
            >
              <span className="material-symbols-outlined text-2xl leading-none block">
                skip_previous
              </span>
            </button>

            <button
              type="button"
              onClick={() => onStepDay(1)}
              disabled={!canStepNextDay}
              className="p-1.5 text-white hover:text-emerald-300 disabled:opacity-35 transition-colors focus:outline-none"
              title="Next day (Shift+→)"
              aria-label="Next day"
            >
              <span className="material-symbols-outlined text-2xl leading-none block">
                skip_next
              </span>
            </button>

            <button
              type="button"
              onClick={onGoToLatest}
              disabled={frameCount === 0}
              className="p-1.5 text-white hover:text-emerald-300 disabled:opacity-35 transition-colors focus:outline-none"
              title="Jump to latest day"
              aria-label="Jump to latest day"
            >
              <span className="material-symbols-outlined text-2xl leading-none block">today</span>
            </button>
          </div>

          {/* Right: speed + fullscreen */}
          <div className="flex items-center gap-2 sm:gap-3">
            <div ref={speedMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setShowSpeedMenu((prev) => !prev)}
                className="flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold tabular-nums text-white hover:text-emerald-300 hover:bg-white/10 transition-colors"
                title="Playback speed"
                aria-label="Playback speed"
                aria-expanded={showSpeedMenu}
              >
                <span className="material-symbols-outlined text-xl leading-none">speed</span>
                <span>{formatSpeed(speed)}x</span>
              </button>

              {showSpeedMenu && (
                <div className="absolute bottom-full right-0 mb-2 flex flex-col gap-0.5 bg-gray-950/95 border border-white/10 rounded-lg p-1.5 shadow-xl backdrop-blur">
                  {SPEED_OPTIONS.map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => {
                        onSpeedChange(option);
                        setShowSpeedMenu(false);
                      }}
                      className={`text-xs px-3 py-1 rounded text-right tabular-nums transition-colors ${
                        speed === option
                          ? 'bg-emerald-500 text-gray-950 font-bold'
                          : 'text-white hover:bg-white/10'
                      }`}
                    >
                      {formatSpeed(option)}x
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onToggleFullscreen}
              className="p-1.5 text-white hover:text-emerald-300 transition-colors"
              title={isFullscreen ? 'Exit fullscreen (F)' : 'Fullscreen (F)'}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
            >
              <span className="material-symbols-outlined text-2xl leading-none block">
                {isFullscreen ? 'fullscreen_exit' : 'fullscreen'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
