import type { ImageFrame, MonthOption, TimelapseData, ViewMode } from './types';

const GCS_BUCKET = import.meta.env.VITE_GCS_BUCKET as string;
const GCS_API_BASE = `https://storage.googleapis.com/storage/v1/b/${GCS_BUCKET}/o`;
const GCS_PUBLIC_BASE = `https://storage.googleapis.com/${GCS_BUCKET}`;

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

const MIDDAY_MINUTES = 12 * 60;

let cachedData: Promise<TimelapseData> | null = null;

/** Format a local Date as YYYY-MM-DD without UTC timezone drift. */
export function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Parse YYYY-MM-DD as a local midnight Date (avoids UTC shift in western timezones). */
export function parseDateKey(dateKey: string): Date {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function formatMonthLabel(monthKey: string): string {
  const [year, month] = monthKey.split('-');
  const monthName = SHORT_MONTHS[Number(month) - 1] ?? month;
  return `${monthName} '${year.slice(2)}`;
}

/** Format YYYY-MM-DD as "12 Dec 2026". */
export function formatDisplayDate(dateKey: string): string {
  const [year, month, day] = dateKey.split('-');
  const monthName = SHORT_MONTHS[Number(month) - 1] ?? month;
  return `${Number(day)} ${monthName} ${year}`;
}

async function fetchImageUrls(): Promise<string[]> {
  if (!GCS_BUCKET) {
    throw new Error('Missing VITE_GCS_BUCKET environment variable.');
  }

  const urls: string[] = [];
  let pageToken: string | undefined;

  do {
    const params = new URLSearchParams();
    if (pageToken) params.set('pageToken', pageToken);

    const response = await fetch(`${GCS_API_BASE}?${params}`);
    if (!response.ok) {
      throw new Error(`Failed to list images (${response.status})`);
    }

    const payload = (await response.json()) as {
      items?: Array<{ name: string }>;
      nextPageToken?: string;
    };

    for (const item of payload.items ?? []) {
      urls.push(`${GCS_PUBLIC_BASE}/${item.name}`);
    }
    pageToken = payload.nextPageToken;
  } while (pageToken);

  return urls.sort();
}

function parseImageFrame(url: string, id: number): ImageFrame | null {
  const fileName = url.split('/').pop() ?? '';
  const match = fileName.match(/(\d{4}-\d{2}-\d{2})_(\d{2})-(\d{2})/);
  if (!match) return null;

  const [, date, hours, minutes] = match;
  const [year, month] = date.split('-');

  return {
    id,
    url,
    date,
    monthKey: `${year}-${month}`,
    time: `${hours}:${minutes}`,
    minutesOfDay: Number(hours) * 60 + Number(minutes),
    displayDate: formatDisplayDate(date),
  };
}

export function buildTimelapseData(urls: string[]): TimelapseData {
  const allFrames: ImageFrame[] = [];
  const framesByDate: Record<string, ImageFrame[]> = {};
  const monthMap = new Map<string, { days: Set<string>; frameCount: number }>();

  for (const url of urls) {
    const frame = parseImageFrame(url, allFrames.length);
    if (!frame) continue;

    allFrames.push(frame);
    (framesByDate[frame.date] ??= []).push(frame);

    let monthStats = monthMap.get(frame.monthKey);
    if (!monthStats) {
      monthStats = { days: new Set(), frameCount: 0 };
      monthMap.set(frame.monthKey, monthStats);
    }
    monthStats.days.add(frame.date);
    monthStats.frameCount += 1;
  }

  const dates = Object.keys(framesByDate).sort();
  const months: MonthOption[] = Array.from(monthMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, stats]) => ({
      key,
      label: formatMonthLabel(key),
      dayCount: stats.days.size,
      frameCount: stats.frameCount,
    }));

  return { allFrames, framesByDate, dates, months };
}

export function loadTimelapseData(): Promise<TimelapseData> {
  if (!cachedData) {
    cachedData = fetchImageUrls()
      .then(buildTimelapseData)
      .catch((error) => {
        cachedData = null;
        throw error;
      });
  }
  return cachedData;
}

/** Pick the frame closest to 12:00 noon so daily playback avoids daylight strobe. */
export function pickMiddayFrame(dayFrames: ImageFrame[]): ImageFrame {
  return dayFrames.reduce((best, frame) => {
    const bestDiff = Math.abs(best.minutesOfDay - MIDDAY_MINUTES);
    const frameDiff = Math.abs(frame.minutesOfDay - MIDDAY_MINUTES);
    return frameDiff < bestDiff ? frame : best;
  });
}

export function getVisibleFrames(
  data: TimelapseData,
  selectedMonth: string,
  viewMode: ViewMode
): ImageFrame[] {
  const matchingDates =
    selectedMonth === 'all'
      ? data.dates
      : data.dates.filter((date) => date.startsWith(`${selectedMonth}-`));

  if (viewMode === 'daily') {
    return matchingDates.map((date) => pickMiddayFrame(data.framesByDate[date]));
  }

  return matchingDates.flatMap((date) => data.framesByDate[date]);
}

/** Keep the user anchored to the same frame or day when switching month or view mode. */
export function findBestFrameIndex(frames: ImageFrame[], target?: ImageFrame): number {
  if (!target || frames.length === 0) return 0;

  const exactIndex = frames.findIndex((frame) => frame.id === target.id);
  if (exactIndex !== -1) return exactIndex;

  const sameDayIndex = frames.findIndex((frame) => frame.date === target.date);
  if (sameDayIndex !== -1) return sameDayIndex;

  return 0;
}

/** Find the frame on a given date, optionally matching the closest time of day. */
export function findFrameIndexOnDate(
  frames: ImageFrame[],
  dateKey: string,
  preferredMinutes?: number
): number {
  let bestIndex = -1;
  let bestDiff = Infinity;

  for (let i = 0; i < frames.length; i += 1) {
    if (frames[i].date !== dateKey) continue;
    if (preferredMinutes === undefined) return i;

    const diff = Math.abs(frames[i].minutesOfDay - preferredMinutes);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestIndex = i;
    }
  }

  return bestIndex;
}
