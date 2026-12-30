import { formatDisplayDate } from './frames';
import type { AvailabilityCounts, AvailabilityHistory, ResolvedAvailability } from './types';

const GCS_BUCKET = import.meta.env.VITE_GCS_BUCKET as string;
// Use the GCS JSON API media endpoint so CORS headers work without bucket-level CORS config
const AVAILABILITY_URL = `https://storage.googleapis.com/storage/v1/b/${GCS_BUCKET}/o/availability.json?alt=media`;
const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

let cachedHistory: Promise<AvailabilityHistory> | null = null;

function isValidCounts(value: unknown): value is AvailabilityCounts {
  if (!value || typeof value !== 'object') return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.available === 'number' &&
    Number.isFinite(record.available) &&
    typeof record.reserved === 'number' &&
    Number.isFinite(record.reserved) &&
    typeof record.optional === 'number' &&
    Number.isFinite(record.optional) &&
    typeof record.sold === 'number' &&
    Number.isFinite(record.sold)
  );
}

async function fetchAvailabilityHistory(): Promise<AvailabilityHistory> {
  if (!GCS_BUCKET) return {};

  const response = await fetch(AVAILABILITY_URL);
  if (response.status === 404) return {};
  if (!response.ok) {
    throw new Error(`Failed to load availability (${response.status})`);
  }

  const raw: unknown = await response.json();
  if (!raw || typeof raw !== 'object') return {};

  const history: AvailabilityHistory = {};
  for (const [dateKey, entry] of Object.entries(raw as Record<string, unknown>)) {
    if (DATE_KEY_PATTERN.test(dateKey) && isValidCounts(entry)) {
      history[dateKey] = entry;
    }
  }
  return history;
}

export function loadAvailabilityHistory(): Promise<AvailabilityHistory> {
  if (!cachedHistory) {
    cachedHistory = fetchAvailabilityHistory().catch(() => {
      cachedHistory = null;
      return {};
    });
  }
  return cachedHistory;
}

/**
 * Resolve availability for the currently viewed timelapse date.
 * Returns the exact day's snapshot if recorded, or null when no data exists for that date.
 * While no date is selected yet (initial load), returns the latest recorded snapshot.
 */
export function resolveAvailabilityForDate(
  history: AvailabilityHistory,
  targetDate?: string
): ResolvedAvailability | null {
  const recordedDates = Object.keys(history).sort();
  if (recordedDates.length === 0) return null;

  if (!targetDate) {
    const latestDate = recordedDates[recordedDates.length - 1];
    return {
      counts: history[latestDate],
      snapshotDate: latestDate,
      displayDate: formatDisplayDate(latestDate),
    };
  }

  if (targetDate in history) {
    return {
      counts: history[targetDate],
      snapshotDate: targetDate,
      displayDate: formatDisplayDate(targetDate),
    };
  }

  return null;
}
