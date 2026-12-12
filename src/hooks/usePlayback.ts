import { useCallback, useEffect, useState } from 'react';
import type { ImageFrame } from '../types';

export const SPEED_OPTIONS = [0.25, 0.5, 1, 1.5, 2] as const;
export type PlaybackSpeed = (typeof SPEED_OPTIONS)[number];

const MAX_RUNTIME_MS = 30_000;
const MAX_FRAME_MS = 150;
const PRELOAD_AHEAD = 5;

const preloadedUrls = new Set<string>();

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

  // Advance frames cleanly on a timer while playing
  useEffect(() => {
    if (!isPlaying || frameCount <= 1) return;

    const delayMs = Math.min(MAX_RUNTIME_MS / frameCount, MAX_FRAME_MS) / speed;
    const timer = window.setTimeout(() => {
      const nextIndex = currentIndex + 1;
      if (nextIndex >= frameCount - 1) {
        onIndexChange(frameCount - 1);
        setIsPlaying(false);
      } else {
        onIndexChange(nextIndex);
      }
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [isPlaying, currentIndex, frameCount, speed, onIndexChange]);

  // Preload upcoming frames ahead of the playhead (deduplicated)
  useEffect(() => {
    if (frameCount === 0) return;

    for (let offset = 1; offset <= PRELOAD_AHEAD; offset += 1) {
      const index = currentIndex + offset;
      if (index >= frameCount) break;

      const { url } = frames[index];
      if (!preloadedUrls.has(url)) {
        preloadedUrls.add(url);
        const img = new Image();
        img.src = url;
      }
    }
  }, [currentIndex, frames, frameCount]);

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
