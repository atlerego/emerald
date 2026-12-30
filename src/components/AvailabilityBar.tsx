import type { AvailabilityCounts, ResolvedAvailability } from '../types';

const AVAILABILITY_SOURCE_URL = 'https://account.bajeskwartier.com/aanbod-emerald/';

interface StatConfig {
  key: keyof AvailabilityCounts;
  label: string;
  numberClass: string;
  dotClass: string;
  barClass: string;
  cardClass: string;
}

const STATS: readonly StatConfig[] = [
  {
    key: 'available',
    label: 'Available',
    numberClass: 'text-emerald-400',
    dotClass: 'bg-emerald-400',
    barClass: 'bg-emerald-400',
    cardClass: 'bg-emerald-500/8 border-emerald-500/20',
  },
  {
    key: 'reserved',
    label: 'Reserved',
    numberClass: 'text-yellow-400',
    dotClass: 'bg-yellow-400',
    barClass: 'bg-yellow-400',
    cardClass: 'bg-yellow-500/8 border-yellow-500/20',
  },
  {
    key: 'optional',
    label: 'Optional',
    numberClass: 'text-orange-400',
    dotClass: 'bg-orange-400',
    barClass: 'bg-orange-400',
    cardClass: 'bg-orange-500/8 border-orange-500/20',
  },
  {
    key: 'sold',
    label: 'Sold',
    numberClass: 'text-red-400',
    dotClass: 'bg-red-400',
    barClass: 'bg-red-400',
    cardClass: 'bg-red-500/8 border-red-500/20',
  },
];

interface AvailabilityBarProps {
  availability: ResolvedAvailability | null;
  hasHistory: boolean;
  viewedDateLabel?: string;
}

export function AvailabilityBar({
  availability,
  hasHistory,
  viewedDateLabel,
}: AvailabilityBarProps) {
  if (!hasHistory) return null;

  const counts = availability?.counts ?? null;
  const total = counts ? counts.available + counts.reserved + counts.optional + counts.sold : 0;

  const dateNote = availability
    ? availability.displayDate
    : viewedDateLabel
      ? `${viewedDateLabel} · No data`
      : 'No data';

  const dateTooltip =
    !availability && viewedDateLabel
      ? `No availability data recorded for ${viewedDateLabel}.`
      : undefined;

  return (
    <section
      aria-label="Unit availability"
      className="mb-4 bg-gray-900/90 border border-gray-800 rounded-xl p-3.5 sm:p-4 flex flex-col gap-3 shadow-lg"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <a
          href={AVAILABILITY_SOURCE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 font-medium text-gray-300 hover:text-white transition-colors"
        >
          <span>The Emerald</span>
          {total > 0 && (
            <>
              <span className="text-gray-600">·</span>
              <span className="text-gray-400 tabular-nums">{total} units</span>
            </>
          )}
          <span
            translate="no"
            className="material-symbols-outlined leading-none text-gray-500"
            style={{ fontSize: '0.9rem' }}
          >
            open_in_new
          </span>
        </a>

        <span title={dateTooltip} className="tabular-nums text-gray-500">
          {dateNote}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {STATS.map((stat) => {
          const value = counts ? counts[stat.key] : null;
          const pct = value !== null && total > 0 ? Math.round((value / total) * 100) : null;

          return (
            <div
              key={stat.key}
              className={`rounded-lg border px-3.5 py-2.5 flex flex-col gap-1 ${stat.cardClass}`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className={`h-2 w-2 rounded-full shrink-0 ${stat.dotClass}`} />
                  <span className="text-xs font-medium text-gray-300">{stat.label}</span>
                </div>
                {pct !== null && (
                  <span className="text-[11px] leading-4 font-medium tabular-nums text-gray-500">
                    {pct}%
                  </span>
                )}
              </div>

              <div
                aria-label={value === null ? `No ${stat.label.toLowerCase()} data` : undefined}
                className={`text-3xl sm:text-4xl font-bold tracking-tight tabular-nums leading-none ${
                  value === null ? 'text-gray-500' : stat.numberClass
                }`}
              >
                {value === null ? '-' : value}
              </div>
            </div>
          );
        })}
      </div>

      <div
        aria-hidden="true"
        className="h-1.5 w-full rounded-full overflow-hidden flex bg-gray-800"
      >
        {counts &&
          total > 0 &&
          STATS.map((stat) => {
            const value = counts[stat.key];
            if (value <= 0) return null;
            return (
              <div
                key={stat.key}
                className={`${stat.barClass} transition-all duration-300`}
                style={{ width: `${(value / total) * 100}%` }}
              />
            );
          })}
      </div>
    </section>
  );
}
