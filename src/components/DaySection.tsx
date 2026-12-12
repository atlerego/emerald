import { DayPicker } from '@daypicker/react';
import '@daypicker/react/style.css';
import { parseDateKey, toDateKey } from '../frames';

interface DaySectionProps {
  selectedDateKey?: string;
  selectedDateLabel?: string;
  monthOverride?: Date;
  availableDates: Record<string, unknown>;
  canStepPrevDay: boolean;
  canStepNextDay: boolean;
  onMonthChange: (month: Date) => void;
  onSelectDate: (dateKey: string) => void;
  onStepDay: (delta: -1 | 1) => void;
}

export function DaySection({
  selectedDateKey,
  selectedDateLabel,
  monthOverride,
  availableDates,
  canStepPrevDay,
  canStepNextDay,
  onMonthChange,
  onSelectDate,
  onStepDay,
}: DaySectionProps) {
  const selectedDate = selectedDateKey ? parseDateKey(selectedDateKey) : undefined;
  const displayMonth = monthOverride ?? selectedDate;

  return (
    <section
      aria-label="Day"
      className="mt-4 bg-gray-900/90 border border-gray-800 rounded-xl p-3.5 sm:p-4 flex flex-col gap-3 shadow-lg"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-400">Day</h2>
          {selectedDateLabel && (
            <>
              <span className="text-gray-600">·</span>
              <span className="text-xs font-medium text-gray-200">{selectedDateLabel}</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onStepDay(-1)}
            disabled={!canStepPrevDay}
            className="inline-flex items-center gap-0.5 px-2 py-1 rounded-md text-xs whitespace-nowrap text-gray-300 bg-gray-800 hover:bg-gray-700 hover:text-white disabled:opacity-35 transition-colors"
          >
            <span translate="no" className="material-symbols-outlined text-base leading-none">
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
            <span translate="no" className="material-symbols-outlined text-base leading-none">
              chevron_right
            </span>
          </button>
        </div>
      </div>

      <div className="flex justify-center pt-1 text-white">
        <DayPicker
          ISOWeek
          mode="single"
          month={displayMonth}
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
    </section>
  );
}
