export type ViewMode = 'daily' | 'all';

export interface ImageFrame {
  id: number;
  url: string;
  date: string; // YYYY-MM-DD
  monthKey: string; // YYYY-MM
  time: string; // HH:MM
  minutesOfDay: number;
  displayDate: string; // e.g. "12 Mar 2026"
}

export interface MonthOption {
  key: string; // YYYY-MM
  year: string; // YYYY
  label: string; // e.g. "Jan", "Feb", "Mar"
  dayCount: number;
  frameCount: number;
}

export interface TimelapseData {
  allFrames: ImageFrame[];
  framesByDate: Record<string, ImageFrame[]>;
  dates: string[];
  months: MonthOption[];
}

export interface AvailabilityCounts {
  available: number;
  reserved: number;
  optional: number;
  sold: number;
}

export type AvailabilityHistory = Record<string, AvailabilityCounts>;

export interface ResolvedAvailability {
  counts: AvailabilityCounts;
  snapshotDate: string; // YYYY-MM-DD
  displayDate: string; // e.g. "12 Dec 2026"
  isExactDate: boolean;
  isFallbackLatest: boolean;
}
