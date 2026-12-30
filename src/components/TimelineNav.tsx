import { useEffect, useRef } from 'react';
import { DayPicker } from '@daypicker/react';
import '@daypicker/react/style.css';
import { parseDateKey, toDateKey } from '../frames';
import type { ImageFrame, MonthOption, ViewMode } from '../types';

export type NavPanel = 'date' | 'time' | 'range' | null;

interface TimelineNavProps {
  months: MonthOption[];
  selectedMonth: string;
  viewMode: ViewMode;
  currentFrame?: ImageFrame;
  dayFrames: ImageFrame[];
  frameCount: number;
  availableDates: Record<string, unknown>;
  latestDateKey?: string;
  monthOverride?: Date;
  activePanel: NavPanel;
  onActivePanelChange: (panel: NavPanel) => void;
  onMonthChange: (month: Date) => void;
  onSelectMonth: (monthKey: string) => void;
  onChangeViewMode: (mode: ViewMode) => void;
  onSelectDate: (dateKey: string) => void;
  onSelectTimeSlot: (frame: ImageFrame) => void;
  onGoToLatest: () => void;
}

interface YearGroup {
  year: string;
  months: MonthOption[];
}

function groupMonthsByYear(months: MonthOption[]): YearGroup[] {
  const groups: YearGroup[] = [];
  for (const month of months) {
    const lastGroup = groups.at(-1);
    if (lastGroup && lastGroup.year === month.year) {
      lastGroup.months.push(month);
    } else {
      groups.push({ year: month.year, months: [month] });
    }
  }
  return groups;
}

export function TimelineNav({
  months,
  selectedMonth,
  viewMode,
  currentFrame,
  dayFrames,
  frameCount,
  availableDates,
  latestDateKey,
  monthOverride,
  activePanel,
  onActivePanelChange,
  onMonthChange,
  onSelectMonth,
  onChangeViewMode,
  onSelectDate,
  onSelectTimeSlot,
  onGoToLatest,
}: TimelineNavProps) {
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!activePanel) return;

    panelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onActivePanelChange(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activePanel, onActivePanelChange]);

  if (months.length === 0) return null;

  const yearGroups = groupMonthsByYear(months);
  const selectedMonthOption = months.find((month) => month.key === selectedMonth);
  const rangeLabel =
    selectedMonth === 'all'
      ? 'All months'
      : selectedMonthOption
        ? `${selectedMonthOption.label} ${selectedMonthOption.year}`
        : selectedMonth;

  const selectedDate = currentFrame ? parseDateKey(currentFrame.date) : undefined;
  const displayMonth = monthOverride ?? selectedDate;
  const firstMonth = parseDateKey(`${months[0].key}-01`);
  const lastMonth = parseDateKey(`${months[months.length - 1].key}-01`);
  const isOnLatestDate = Boolean(latestDateKey && currentFrame?.date === latestDateKey);

  const togglePanel = (panel: Exclude<NavPanel, null>) => {
    onActivePanelChange(activePanel === panel ? null : panel);
  };

  const triggerClass = (isOpen: boolean) =>
    `inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap border transition-colors ${
      isOpen
        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
        : 'bg-gray-800/80 text-gray-200 border-gray-700/70 hover:bg-gray-800 hover:text-white'
    }`;

  const rangeCountLabel =
    viewMode === 'daily'
      ? `${frameCount} ${frameCount === 1 ? 'day' : 'days'}`
      : `${frameCount} ${frameCount === 1 ? 'photo' : 'photos'}`;

  return (
    <section
      aria-label="Timeline navigation"
      className="mt-3 sm:mt-4 bg-gray-900/90 border border-gray-800 rounded-xl shadow-lg overflow-hidden"
    >
      {/* Compact control bar */}
      <div className="p-2.5 sm:px-3.5 sm:py-2.5 flex flex-wrap items-center justify-between gap-2">
        {/* Left: Jump to specific date or hour */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => togglePanel('date')}
            aria-expanded={activePanel === 'date'}
            aria-controls="nav-panel-date"
            title="Pick a date from the calendar"
            className={triggerClass(activePanel === 'date')}
          >
            <span
              translate="no"
              className="material-symbols-outlined text-base leading-none text-emerald-400"
            >
              calendar_month
            </span>
            <span className="tabular-nums">{currentFrame?.displayDate ?? 'Date'}</span>
            <span
              translate="no"
              className={`material-symbols-outlined text-base leading-none text-gray-400 transition-transform ${
                activePanel === 'date' ? 'rotate-180 text-emerald-300' : ''
              }`}
            >
              expand_more
            </span>
          </button>

          {currentFrame && dayFrames.length > 0 && (
            <button
              type="button"
              onClick={() => togglePanel('time')}
              aria-expanded={activePanel === 'time'}
              aria-controls="nav-panel-time"
              title={`Pick time of day (${dayFrames.length} ${dayFrames.length === 1 ? 'photo' : 'photos'})`}
              className={triggerClass(activePanel === 'time')}
            >
              <span
                translate="no"
                className="material-symbols-outlined text-base leading-none text-emerald-400"
              >
                schedule
              </span>
              <span className="tabular-nums">{currentFrame.time}</span>
              <span
                translate="no"
                className={`material-symbols-outlined text-base leading-none text-gray-400 transition-transform ${
                  activePanel === 'time' ? 'rotate-180 text-emerald-300' : ''
                }`}
              >
                expand_more
              </span>
            </button>
          )}
        </div>

        {/* Right: Timeline scope (month/all) and density (1/day vs all photos) */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => togglePanel('range')}
            aria-expanded={activePanel === 'range'}
            aria-controls="nav-panel-range"
            title="Choose which month or full timeline to play"
            className={triggerClass(activePanel === 'range')}
          >
            <span
              translate="no"
              className={`material-symbols-outlined text-base leading-none ${
                activePanel === 'range' ? 'text-emerald-400' : 'text-gray-400'
              }`}
            >
              date_range
            </span>
            <span className="hidden sm:inline text-gray-400 font-normal">Range</span>
            <span className="tabular-nums">{rangeLabel}</span>
            <span
              translate="no"
              className={`material-symbols-outlined text-base leading-none text-gray-400 transition-transform ${
                activePanel === 'range' ? 'rotate-180 text-emerald-300' : ''
              }`}
            >
              expand_more
            </span>
          </button>

          <div
            role="group"
            aria-label="Timeline density"
            className="inline-flex shrink-0 rounded-lg bg-gray-950 p-0.5 border border-gray-800"
          >
            <button
              type="button"
              onClick={() => onChangeViewMode('daily')}
              title="One midday photo per day (smooth timelapse)"
              className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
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
              className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                viewMode === 'all'
                  ? 'bg-emerald-500 text-gray-950 font-semibold'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              All photos
            </button>
          </div>
        </div>
      </div>

      {/* On-demand picker drawer (at most one panel open at a time) */}
      {activePanel === 'date' && (
        <div
          ref={panelRef}
          id="nav-panel-date"
          className="border-t border-gray-800 px-3.5 py-3.5 sm:px-4 bg-gray-950/40 flex flex-col gap-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold uppercase tracking-wider text-gray-400">Calendar</span>
              {currentFrame && (
                <>
                  <span className="text-gray-600">·</span>
                  <span className="font-medium text-gray-200">{currentFrame.displayDate}</span>
                </>
              )}
            </div>

            <div className="flex items-center gap-2">
              {!isOnLatestDate && latestDateKey && (
                <button
                  type="button"
                  onClick={onGoToLatest}
                  className="text-xs font-medium text-emerald-400 hover:text-emerald-300 transition-colors"
                >
                  Jump to latest
                </button>
              )}
              <button
                type="button"
                onClick={() => onActivePanelChange(null)}
                aria-label="Close calendar"
                className="p-1 rounded-md text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
              >
                <span
                  translate="no"
                  className="material-symbols-outlined text-base leading-none block"
                >
                  close
                </span>
              </button>
            </div>
          </div>

          <div className="flex justify-center text-white">
            <DayPicker
              ISOWeek
              mode="single"
              month={displayMonth}
              startMonth={firstMonth}
              endMonth={lastMonth}
              onMonthChange={onMonthChange}
              selected={selectedDate}
              onSelect={(date) => {
                if (!date) return;
                const key = toDateKey(date);
                if (key in availableDates) {
                  onSelectDate(key);
                }
              }}
              disabled={(date) => !(toDateKey(date) in availableDates)}
            />
          </div>
        </div>
      )}

      {activePanel === 'time' && currentFrame && dayFrames.length > 0 && (
        <div
          ref={panelRef}
          id="nav-panel-time"
          className="border-t border-gray-800 px-3.5 py-3.5 sm:px-4 bg-gray-950/40 flex flex-col gap-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold uppercase tracking-wider text-gray-400">
                Time of day
              </span>
              <span className="text-gray-600">·</span>
              <span className="font-medium text-gray-200">{currentFrame.displayDate}</span>
              <span className="text-gray-600">·</span>
              <span className="text-gray-400 tabular-nums">
                {dayFrames.length} {dayFrames.length === 1 ? 'photo' : 'photos'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => onActivePanelChange(null)}
              aria-label="Close time picker"
              className="p-1 rounded-md text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
            >
              <span
                translate="no"
                className="material-symbols-outlined text-base leading-none block"
              >
                close
              </span>
            </button>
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
        </div>
      )}

      {activePanel === 'range' && (
        <div
          ref={panelRef}
          id="nav-panel-range"
          className="border-t border-gray-800 px-3.5 py-3.5 sm:px-4 bg-gray-950/40 flex flex-col gap-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold uppercase tracking-wider text-gray-400">
                Timeline range
              </span>
              <span className="text-gray-600">·</span>
              <span className="text-gray-400 tabular-nums">{rangeCountLabel}</span>
            </div>

            <button
              type="button"
              onClick={() => onActivePanelChange(null)}
              aria-label="Close range picker"
              className="p-1 rounded-md text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
            >
              <span
                translate="no"
                className="material-symbols-outlined text-base leading-none block"
              >
                close
              </span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onSelectMonth('all')}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                selectedMonth === 'all'
                  ? 'bg-emerald-500 text-gray-950 font-semibold'
                  : 'bg-gray-800 text-gray-300 hover:bg-gray-700 hover:text-white'
              }`}
            >
              All
            </button>

            {yearGroups.map((group) => (
              <div
                key={group.year}
                role="group"
                aria-label={`Months in ${group.year}`}
                className="inline-flex flex-wrap items-center gap-1.5 rounded-lg bg-gray-950/70 border border-gray-800 px-2.5 py-1.5"
              >
                <span className="text-xs font-semibold tabular-nums text-gray-400 pr-2 mr-0.5 border-r border-gray-800 select-none">
                  {group.year}
                </span>

                {group.months.map((month) => {
                  const isSelected = selectedMonth === month.key;
                  const isCurrentInAll =
                    selectedMonth === 'all' && currentFrame?.monthKey === month.key;

                  return (
                    <button
                      key={month.key}
                      type="button"
                      onClick={() => onSelectMonth(month.key)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                        isSelected
                          ? 'bg-emerald-500 text-gray-950 font-semibold'
                          : isCurrentInAll
                            ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-inset ring-emerald-500/40 hover:bg-emerald-500/25'
                            : 'bg-gray-800/90 text-gray-300 hover:bg-gray-700 hover:text-white'
                      }`}
                      title={`${month.label} ${month.year} · ${month.dayCount} days · ${month.frameCount} photos`}
                    >
                      {month.label}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
