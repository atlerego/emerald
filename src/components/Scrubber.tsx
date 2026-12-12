import { useRef, type PointerEvent } from 'react';

interface ScrubberProps {
  value: number;
  max: number;
  valueText?: string;
  isRotated: boolean;
  onChange: (value: number) => void;
  onCommit?: () => void;
}

/**
 * Pointer-driven timeline scrubber.
 * Handles both normal horizontal orientation and CSS 90deg-rotated portrait fullscreen on iOS,
 * where native <input type="range"> dragging breaks along the rotated axis.
 */
export function Scrubber({ value, max, valueText, isRotated, onChange, onCommit }: ScrubberProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const safeMax = Math.max(0, max);
  const progress = safeMax > 0 ? (value / safeMax) * 100 : 0;

  function updateFromPointer(event: PointerEvent<HTMLDivElement>) {
    const track = trackRef.current;
    if (!track || safeMax === 0) return;

    const rect = track.getBoundingClientRect();
    const rawRatio = isRotated
      ? (event.clientY - rect.top) / rect.height
      : (event.clientX - rect.left) / rect.width;
    const clamped = Math.min(1, Math.max(0, rawRatio));
    onChange(Math.round(clamped * safeMax));
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (safeMax === 0) return;
    event.stopPropagation();
    draggingRef.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    updateFromPointer(event);
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!draggingRef.current) return;
    updateFromPointer(event);
  }

  function handlePointerEnd(event: PointerEvent<HTMLDivElement>) {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    onCommit?.();
  }

  return (
    <div
      ref={trackRef}
      role="slider"
      tabIndex={0}
      aria-label="Timeline position"
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-valuenow={value}
      aria-valuetext={valueText}
      onClick={(event) => event.stopPropagation()}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      className="relative w-full py-1.5 sm:py-2.5 cursor-pointer touch-none select-none group/scrubber focus:outline-none"
    >
      <div className="relative h-1.5 w-full rounded-full bg-white/25 overflow-hidden">
        <div className="h-full rounded-full bg-emerald-400" style={{ width: `${progress}%` }} />
      </div>
      <div
        className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-3.5 w-3.5 rounded-full bg-white shadow ring-2 ring-emerald-400/70 transition-transform group-hover/scrubber:scale-115"
        style={{ left: `${progress}%` }}
      />
    </div>
  );
}
