import { format, getISODay, parseISO } from 'date-fns';

export const ISO_WEEKDAYS: { value: number; short: string; full: string }[] = [
  { value: 1, short: 'Mon', full: 'Monday' },
  { value: 2, short: 'Tue', full: 'Tuesday' },
  { value: 3, short: 'Wed', full: 'Wednesday' },
  { value: 4, short: 'Thu', full: 'Thursday' },
  { value: 5, short: 'Fri', full: 'Friday' },
  { value: 6, short: 'Sat', full: 'Saturday' },
  { value: 7, short: 'Sun', full: 'Sunday' },
];

export const getTodayDateString = (): string => format(new Date(), 'yyyy-MM-dd');

export const getTodayIsoWeekday = (): number => getISODay(new Date());

export const formatDisplayDate = (dateStr: string): string => {
  try {
    return format(parseISO(dateStr), 'EEE, MMM d, yyyy');
  } catch {
    return dateStr;
  }
};

export const formatShortDate = (dateStr: string): string => {
  try {
    return format(parseISO(dateStr), 'MMM d');
  } catch {
    return dateStr;
  }
};

export const formatClassDaysSummary = (classDays: number[]): string => {
  if (classDays.length === 0) return 'No class days';
  const sorted = [...classDays].sort((a, b) => a - b);
  return sorted
    .map((d) => ISO_WEEKDAYS.find((w) => w.value === d)?.short ?? '')
    .filter(Boolean)
    .join(' · ');
};

export const formatTimeDisplay = (timeStr: string | null): string => {
  if (!timeStr) return 'No reminder';
  const [hourRaw, minuteRaw] = timeStr.split(':');
  const hour = Number.parseInt(hourRaw ?? '', 10);
  const minute = Number.parseInt(minuteRaw ?? '', 10);
  if (Number.isNaN(hour) || Number.isNaN(minute)) return timeStr;
  const d = new Date();
  d.setHours(hour, minute, 0, 0);
  return format(d, 'h:mm a');
};
