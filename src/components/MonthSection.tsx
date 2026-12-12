import type { MonthOption, ViewMode } from '../types';

interface MonthSectionProps {
  months: MonthOption[];
  selectedMonth: string;
  currentMonthKey?: string;
  viewMode: ViewMode;
  onSelectMonth: (monthKey: string) => void;
  onChangeViewMode: (mode: ViewMode) => void;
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

export function MonthSection({
  months,
  selectedMonth,
  currentMonthKey,
  viewMode,
  onSelectMonth,
  onChangeViewMode,
}: MonthSectionProps) {
  if (months.length === 0) return null;

  const yearGroups = groupMonthsByYear(months);

  return (
    <section
      aria-label="Month"
      className="mt-4 bg-gray-900/90 border border-gray-800 rounded-xl p-3.5 sm:p-4 flex flex-col gap-3 shadow-lg"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-400">Month</h2>

        {/* Density toggle: 1 midday photo/day vs all hourly photos */}
        <div
          role="group"
          aria-label="Timeline density"
          className="inline-flex shrink-0 rounded-lg bg-gray-950 p-1 border border-gray-800"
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
              const isCurrentInAll = selectedMonth === 'all' && currentMonthKey === month.key;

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
    </section>
  );
}
