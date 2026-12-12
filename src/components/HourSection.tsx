import type { ImageFrame } from '../types';

interface HourSectionProps {
  currentFrame?: ImageFrame;
  dayFrames: ImageFrame[];
  onSelectTimeSlot: (frame: ImageFrame) => void;
}

export function HourSection({ currentFrame, dayFrames, onSelectTimeSlot }: HourSectionProps) {
  if (!currentFrame || dayFrames.length === 0) return null;

  return (
    <section
      aria-label="Hour"
      className="mt-4 bg-gray-900/90 border border-gray-800 rounded-xl p-3.5 sm:p-4 flex flex-col gap-3 shadow-lg"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-400">Hour</h2>
          <span className="text-gray-600">·</span>
          <span className="text-xs font-medium tabular-nums text-gray-200">
            {currentFrame.time}
          </span>
        </div>

        <span className="text-xs text-gray-400 tabular-nums">
          {dayFrames.length} {dayFrames.length === 1 ? 'photo' : 'photos'}
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {dayFrames.map((frame) => {
          const isSelected = frame.id === currentFrame.id;
          return (
            <button
              key={frame.id}
              type="button"
              onClick={() => onSelectTimeSlot(frame)}
              className={`px-3 py-1.5 rounded-lg text-xs tabular-nums transition-colors ${
                isSelected
                  ? 'bg-emerald-500 text-gray-950 font-semibold'
                  : 'bg-gray-800/90 text-gray-300 hover:bg-gray-700 hover:text-white'
              }`}
            >
              {frame.time}
            </button>
          );
        })}
      </div>
    </section>
  );
}
