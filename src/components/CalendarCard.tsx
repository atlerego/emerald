import { DayPicker } from '@daypicker/react';
import '@daypicker/react/style.css';
import { parseDateKey, toDateKey } from '../frames';

interface CalendarCardProps {
  selectedDateKey?: string;
  monthOverride?: Date;
  availableDates: Record<string, unknown>;
  onMonthChange: (month: Date) => void;
  onSelectDate: (dateKey: string) => void;
}

export function CalendarCard({
  selectedDateKey,
  monthOverride,
  availableDates,
  onMonthChange,
  onSelectDate,
}: CalendarCardProps) {
  const selectedDate = selectedDateKey ? parseDateKey(selectedDateKey) : undefined;
  const displayMonth = monthOverride ?? selectedDate;

  return (
    <div className="mt-6 flex justify-center">
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 shadow-lg text-white">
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
    </div>
  );
}
