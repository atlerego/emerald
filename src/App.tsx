import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { loadAvailabilityHistory, resolveAvailabilityForDate } from './availability';
import { AvailabilityBar } from './components/AvailabilityBar';
import { Player } from './components/Player';
import { TimelineNav, type NavPanel } from './components/TimelineNav';
import {
  findBestFrameIndex,
  findFrameIndexOnDate,
  getVisibleFrames,
  loadTimelapseData,
  toDateKey,
} from './frames';
import { useFullscreen } from './hooks/useFullscreen';
import { usePlayback } from './hooks/usePlayback';
import type { AvailabilityHistory, ImageFrame, TimelapseData, ViewMode } from './types';

const EMPTY_DATA: TimelapseData = {
  allFrames: [],
  framesByDate: {},
  dates: [],
  months: [],
};

function App() {
  const [data, setData] = useState<TimelapseData>(EMPTY_DATA);
  const [availabilityHistory, setAvailabilityHistory] = useState<AvailabilityHistory>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('daily');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [calendarMonth, setCalendarMonth] = useState<Date | undefined>(undefined);
  const [activeNavPanel, setActiveNavPanel] = useState<NavPanel>(null);

  const playerRef = useRef<HTMLDivElement | null>(null);

  // Load images and availability history once on mount.
  useEffect(() => {
    let cancelled = false;

    loadTimelapseData()
      .then((loaded) => {
        if (!cancelled) {
          const todayKey = toDateKey(new Date());
          const initialDate = todayKey in loaded.framesByDate ? todayKey : loaded.dates.at(-1);
          const initialMonth = initialDate ? initialDate.slice(0, 7) : 'all';
          const initialFrames = getVisibleFrames(loaded, initialMonth, 'daily');
          const initialIndex = initialDate ? findFrameIndexOnDate(initialFrames, initialDate) : 0;

          setData(loaded);
          setSelectedMonth(initialMonth);
          setCurrentIndex(Math.max(initialIndex, 0));
          setIsLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load timelapse photos.');
          setIsLoading(false);
        }
      });

    loadAvailabilityHistory().then((history) => {
      if (!cancelled) {
        setAvailabilityHistory(history);
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const visibleFrames = useMemo(
    () => getVisibleFrames(data, selectedMonth, viewMode),
    [data, selectedMonth, viewMode]
  );

  const currentFrame = visibleFrames[currentIndex];
  const dayFrames = currentFrame ? (data.framesByDate[currentFrame.date] ?? []) : [];
  const hasAvailabilityHistory = Object.keys(availabilityHistory).length > 0;
  const resolvedAvailability = useMemo(
    () => resolveAvailabilityForDate(availabilityHistory, currentFrame?.date),
    [availabilityHistory, currentFrame?.date]
  );

  const latestDateKey = data.dates.at(-1);
  const currentDatePos = currentFrame ? data.dates.indexOf(currentFrame.date) : -1;
  const canStepPrevDay = currentDatePos > 0;
  const canStepNextDay = currentDatePos !== -1 && currentDatePos < data.dates.length - 1;

  const { isPlaying, isAtEnd, speed, setSpeed, togglePlay, pause } = usePlayback({
    frames: visibleFrames,
    currentIndex,
    onIndexChange: setCurrentIndex,
  });

  const { isFullscreen, isFakeFullscreen, isManualRotate, isRotated, toggleFullscreen } =
    useFullscreen(playerRef);

  const handleTogglePlay = useCallback(() => {
    if (!isPlaying) {
      setActiveNavPanel(null);
    }
    togglePlay();
  }, [isPlaying, togglePlay]);

  const handleSeek = useCallback(
    (index: number) => {
      setCurrentIndex(index);
      setCalendarMonth(undefined);
      pause();
    },
    [pause]
  );

  const handleSelectMonth = useCallback(
    (monthKey: string) => {
      const nextFrames = getVisibleFrames(data, monthKey, viewMode);
      setSelectedMonth(monthKey);
      setCurrentIndex(findBestFrameIndex(nextFrames, currentFrame));
      setCalendarMonth(undefined);
      pause();
    },
    [data, viewMode, currentFrame, pause]
  );

  const handleChangeViewMode = useCallback(
    (nextMode: ViewMode) => {
      const nextFrames = getVisibleFrames(data, selectedMonth, nextMode);
      setViewMode(nextMode);
      setCurrentIndex(findBestFrameIndex(nextFrames, currentFrame));
      pause();
    },
    [data, selectedMonth, currentFrame, pause]
  );

  const handleSelectDate = useCallback(
    (dateKey: string, preferredMinutes?: number) => {
      const nextMonth =
        selectedMonth !== 'all' && !dateKey.startsWith(`${selectedMonth}-`)
          ? dateKey.slice(0, 7)
          : selectedMonth;

      const nextFrames = getVisibleFrames(data, nextMonth, viewMode);
      const nextIndex = findFrameIndexOnDate(nextFrames, dateKey, preferredMinutes);
      if (nextIndex === -1) return;

      setSelectedMonth(nextMonth);
      setCurrentIndex(nextIndex);
      setCalendarMonth(undefined);
      pause();
    },
    [data, selectedMonth, viewMode, pause]
  );

  const handleStepDay = useCallback(
    (delta: -1 | 1) => {
      if (currentDatePos === -1) return;
      const nextDate = data.dates[currentDatePos + delta];
      if (nextDate) {
        handleSelectDate(nextDate, currentFrame?.minutesOfDay);
      }
    },
    [currentDatePos, data.dates, currentFrame?.minutesOfDay, handleSelectDate]
  );

  const handleSelectTimeSlot = useCallback(
    (frame: ImageFrame) => {
      const existingIndex = visibleFrames.findIndex((item) => item.id === frame.id);
      if (existingIndex !== -1) {
        handleSeek(existingIndex);
        return;
      }

      // Clicking a specific hour while in 1/day mode switches to all photos so scrubbing matches
      const nextFrames = getVisibleFrames(data, selectedMonth, 'all');
      const nextIndex = nextFrames.findIndex((item) => item.id === frame.id);
      setViewMode('all');
      setCurrentIndex(Math.max(nextIndex, 0));
      setCalendarMonth(undefined);
      pause();
    },
    [visibleFrames, handleSeek, data, selectedMonth, pause]
  );

  const handleGoToLatest = useCallback(() => {
    if (latestDateKey) {
      handleSelectDate(latestDateKey);
    }
  }, [latestDateKey, handleSelectDate]);

  // Keyboard shortcuts: Left/Right = frame, Shift+Left/Right = day, Space = play/pause, F = fullscreen
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if (event.key === 'ArrowRight') {
        event.preventDefault();
        if (event.shiftKey) {
          handleStepDay(1);
        } else if (visibleFrames.length > 0) {
          handleSeek(Math.min(currentIndex + 1, visibleFrames.length - 1));
        }
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        if (event.shiftKey) {
          handleStepDay(-1);
        } else if (visibleFrames.length > 0) {
          handleSeek(Math.max(currentIndex - 1, 0));
        }
      } else if (event.key === ' ') {
        event.preventDefault();
        handleTogglePlay();
      } else if (
        (event.key === 'f' || event.key === 'F') &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey
      ) {
        event.preventDefault();
        void toggleFullscreen();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    currentIndex,
    visibleFrames.length,
    handleSeek,
    handleStepDay,
    handleTogglePlay,
    toggleFullscreen,
  ]);

  return (
    <main className="min-h-dvh bg-gray-950 flex flex-col items-center justify-start pt-[max(1.5rem,env(safe-area-inset-top))] pb-10 px-4">
      <div className="w-full max-w-6xl">
        <AvailabilityBar
          availability={resolvedAvailability}
          hasHistory={hasAvailabilityHistory}
          viewedDateLabel={currentFrame?.displayDate}
        />

        <Player
          playerRef={playerRef}
          currentFrame={currentFrame}
          currentIndex={currentIndex}
          frameCount={visibleFrames.length}
          viewMode={viewMode}
          isLoading={isLoading}
          error={error}
          isPlaying={isPlaying}
          isAtEnd={isAtEnd}
          speed={speed}
          isFullscreen={isFullscreen}
          isFakeFullscreen={isFakeFullscreen}
          isManualRotate={isManualRotate}
          isRotated={isRotated}
          canStepPrevDay={canStepPrevDay}
          canStepNextDay={canStepNextDay}
          onSeek={handleSeek}
          onTogglePlay={handleTogglePlay}
          onStepDay={handleStepDay}
          onGoToLatest={handleGoToLatest}
          onSpeedChange={setSpeed}
          onToggleFullscreen={toggleFullscreen}
        />

        <TimelineNav
          months={data.months}
          selectedMonth={selectedMonth}
          viewMode={viewMode}
          currentFrame={currentFrame}
          dayFrames={dayFrames}
          frameCount={visibleFrames.length}
          availableDates={data.framesByDate}
          latestDateKey={latestDateKey}
          monthOverride={isPlaying ? undefined : calendarMonth}
          activePanel={activeNavPanel}
          onActivePanelChange={setActiveNavPanel}
          onMonthChange={setCalendarMonth}
          onSelectMonth={handleSelectMonth}
          onChangeViewMode={handleChangeViewMode}
          onSelectDate={handleSelectDate}
          onSelectTimeSlot={handleSelectTimeSlot}
          onGoToLatest={handleGoToLatest}
        />
      </div>
    </main>
  );
}

export default App;
