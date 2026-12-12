import { useCallback, useEffect, useState } from 'react';
import { loadImage, preloadImage } from '../imageCache';
import type { ImageFrame } from '../types';

export const SPEED_OPTIONS = [0.25, 0.5, 1, 1.5, 2] as const;
export type PlaybackSpeed = (typeof SPEED_OPTIONS)[number];

const MAX_RUNTIME_MS = 30_000;
const MAX_FRAME_MS = 150;
const PRELOAD_PLAYING_AHEAD = 8;
const PRELOAD_PAUSED_RADIUS = 5;

export function formatSpeed(speed: number): string {
  return speed.toFixed(2).replace(/(\d\.\d)0$/, '$1');
}

interface UsePlaybackOptions {
  frames: ImageFrame[];
  currentIndex: number;
  onIndexChange: (index: number) => void;
}

export function usePlayback({ frames, currentIndex, onIndexChange }: UsePlaybackOptions) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);

  const frameCount = frames.length;
  const isAtEnd = frameCount > 0 && currentIndex >= frameCount - 1 && !isPlaying;

  // Advance frames on a timer while waiting for the next frame to finish decoding
  useEffect(() => {
    if (!isPlaying || frameCount <= 1) return;

    const nextIndex = Math.min(currentIndex + 1, frameCount - 1);
    const delayMs = Math.min(MAX_RUNTIME_MS / frameCount, MAX_FRAME_MS) / speed;
    let cancelled = false;
    let timerId: number | null = null;

    const delayPromise = new Promise<void>((resolve) => {
      timerId = window.setTimeout(resolve, delayMs);
    });
    const decodePromise = loadImage(frames[nextIndex].url).catch(() => undefined);

    void Promise.all([delayPromise, decodePromise]).then(() => {
      if (cancelled) return;
      onIndexChange(nextIndex);
      if (nextIndex >= frameCount - 1) {
        setIsPlaying(false);
      }
    });

    return () => {
      cancelled = true;
      if (timerId !== null) {
        window.clearTimeout(timerId);
      }
    };
  }, [isPlaying, currentIndex, frames, frameCount, speed, onIndexChange]);

  // Preload and decode nearby frames (forward while playing, both directions while browsing)
  useEffect(() => {
    if (frameCount === 0) return;

    if (isPlaying) {
      for (let offset = 1; offset <= PRELOAD_PLAYING_AHEAD; offset += 1) {
        const index = currentIndex + offset;
        if (index >= frameCount) break;
        preloadImage(frames[index].url);
      }
      return;
    }

    for (let offset = 1; offset <= PRELOAD_PAUSED_RADIUS; offset += 1) {
      const prevIndex = currentIndex - offset;
      if (prevIndex >= 0) {
        preloadImage(frames[prevIndex].url);
      }
      const nextIndex = currentIndex + offset;
      if (nextIndex < frameCount) {
        preloadImage(frames[nextIndex].url);
      }
    }
  }, [currentIndex, frames, frameCount, isPlaying]);

  const pause = useCallback(() => setIsPlaying(false), []);

  const togglePlay = useCallback(() => {
    if (frameCount <= 1) return;

    if (isAtEnd) {
      onIndexChange(0);
      setIsPlaying(true);
    } else {
      setIsPlaying((prev) => !prev);
    }
  }, [frameCount, isAtEnd, onIndexChange]);

  return {
    isPlaying,
    isAtEnd,
    speed,
    setSpeed,
    togglePlay,
    pause,
  };
}
