import type { ImageFrame, MonthOption, ViewMode } from '../types';

interface TimelineNavProps {
  months: MonthOption[];
  selectedMonth: string;
  viewMode: ViewMode;
  currentFrame?: ImageFrame;
  dayFrames: ImageFrame[];
  canStepPrevDay: boolean;
  canStepNextDay: boolean;
  onSelectMonth: (monthKey: string) => void;
  onChangeViewMode: (mode: ViewMode) => void;
  onSelectTimeSlot: (frame: ImageFrame) => void;
  onStepDay: (delta: -1 | 1) => void;
}

export function TimelineNav({
  months,
  selectedMonth,
  viewMode,
  currentFrame,
  dayFrames,
  canStepPrevDay,
  canStepNextDay,
  onSelectMonth,
  onChangeViewMode,
  onSelectTimeSlot,
  onStepDay,
}: TimelineNavProps) {
  if (months.length === 0) return null;

  return (
    <section
      aria-label="Timeline navigation"
      className="mt-4 bg-gray-900/90 border border-gray-800 rounded-xl p-3.5 sm:p-4 flex flex-col gap-3.5 shadow-lg"
    >
      {/* Row 1: Month segmentation + Daily/All density toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onSelectMonth('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              selectedMonth === 'all'
                ? 'bg-emerald-500 text-gray-950 font-semibold'
                : 'bg-gray-800 text-gray-300 hover:bg-gray-700 hover:text-white'
            }`}
          >
            All
          </button>

          {months.map((month) => (
            <button
              key={month.key}
              type="button"
              onClick={() => onSelectMonth(month.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                selectedMonth === month.key
                  ? 'bg-emerald-500 text-gray-950 font-semibold'
                  : 'bg-gray-800 text-gray-300 hover:bg-gray-700 hover:text-white'
              }`}
              title={`${month.dayCount} days · ${month.frameCount} photos`}
            >
              {month.label}
            </button>
          ))}
        </div>

        {/* Density toggle: 1 midday photo/day vs all hourly photos */}
        <div
          role="group"
          aria-label="Timeline density"
          className="inline-flex self-start sm:self-auto shrink-0 rounded-lg bg-gray-950 p-1 border border-gray-800"
        >
          <button
            type="button"
            onClick={() => onChangeViewMode('daily')}
            title="One midday photo per day (smooth timelapse)"
            className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
              viewMode === 'daily'
                ? 'bg-emerald-500 text-gray-950 font-semibold'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            1/day
          </button>
          <button
            type="button"
            onClick={() => onChangeViewMode('all')}
            title="Every captured photo"
            className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
              viewMode === 'all'
                ? 'bg-emerald-500 text-gray-950 font-semibold'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            All photos
          </button>
        </div>
      </div>

      {/* Row 2: Current day's hourly time-slot pills + Prev/Next Day */}
      {currentFrame && dayFrames.length > 0 && (
        <div className="pt-3 border-t border-gray-800 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs text-gray-400">
              <span className="font-semibold text-gray-200">{currentFrame.displayDate}</span>
              <span className="mx-1.5 text-gray-600">·</span>
              <span>
                {dayFrames.length} {dayFrames.length === 1 ? 'photo' : 'photos'}
              </span>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => onStepDay(-1)}
                disabled={!canStepPrevDay}
                className="inline-flex items-center gap-0.5 px-2 py-1 rounded-md text-xs whitespace-nowrap text-gray-300 bg-gray-800 hover:bg-gray-700 hover:text-white disabled:opacity-35 transition-colors"
              >
                <span className="material-symbols-outlined text-base leading-none">
                  chevron_left
                </span>
                <span>Prev day</span>
              </button>
              <button
                type="button"
                onClick={() => onStepDay(1)}
                disabled={!canStepNextDay}
                className="inline-flex items-center gap-0.5 px-2 py-1 rounded-md text-xs whitespace-nowrap text-gray-300 bg-gray-800 hover:bg-gray-700 hover:text-white disabled:opacity-35 transition-colors"
              >
                <span>Next day</span>
                <span className="material-symbols-outlined text-base leading-none">
                  chevron_right
                </span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {dayFrames.map((frame) => {
              const isSelected = frame.id === currentFrame.id;
              return (
                <button
                  key={frame.id}
                  type="button"
                  onClick={() => onSelectTimeSlot(frame)}
                  className={`px-2.5 py-1 rounded-md text-xs tabular-nums transition-colors ${
                    isSelected
                      ? 'bg-emerald-500 text-gray-950 font-semibold'
                      : 'bg-gray-800/80 text-gray-300 hover:bg-gray-700 hover:text-white'
                  }`}
                >
                  {frame.time}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
