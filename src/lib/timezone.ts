const DHAKA_TZ = "Asia/Dhaka";

/**
 * Returns YYYY-MM-DD in Asia/Dhaka timezone.
 */
export function toDhakaDateString(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: DHAKA_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/**
 * Returns UTC Date bounds [start, end) corresponding to a given YYYY-MM-DD in Asia/Dhaka (+06:00).
 */
export function getDhakaDayRange(dateStr?: string): { start: Date; end: Date; dateStr: string } {
  const d = dateStr || toDhakaDateString(new Date());
  const start = new Date(`${d}T00:00:00+06:00`);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return { start, end, dateStr: d };
}

/**
 * Returns UTC Date bounds [start, end) for a range of YYYY-MM-DD strings inclusive in Asia/Dhaka.
 */
export function getDhakaDateRange(startDateStr: string, endDateStr: string): { start: Date; end: Date } {
  const start = new Date(`${startDateStr}T00:00:00+06:00`);
  const endBase = new Date(`${endDateStr}T00:00:00+06:00`);
  const end = new Date(endBase.getTime() + 24 * 60 * 60 * 1000);
  return { start, end };
}

/**
 * Returns current month's [start, end) and previous month's same-day-count [prevStart, prevEnd)
 * for fair comparison of an unfinished month.
 */
export function getMonthComparisonRanges(now: Date = new Date()): {
  currentStart: Date;
  currentEnd: Date;
  previousStart: Date;
  previousEnd: Date;
  daysElapsed: number;
} {
  const todayStr = toDhakaDateString(now);
  const [yearStr, monthStr, dayStr] = todayStr.split("-");
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10); // 1-12
  const day = parseInt(dayStr, 10);

  const currentStartStr = `${yearStr}-${monthStr}-01`;
  const { start: currentStart } = getDhakaDayRange(currentStartStr);
  const { end: currentEnd } = getDhakaDayRange(todayStr);

  const prevMonth = month === 1 ? 12 : month - 1;
  const prevYear = month === 1 ? year - 1 : year;
  const prevMonthStr = String(prevMonth).padStart(2, "0");
  const prevDaysInMonth = new Date(prevYear, prevMonth, 0).getDate();
  const clampedDay = Math.min(day, prevDaysInMonth);

  const prevStartStr = `${prevYear}-${prevMonthStr}-01`;
  const prevEndStr = `${prevYear}-${prevMonthStr}-${String(clampedDay).padStart(2, "0")}`;
  const { start: previousStart } = getDhakaDayRange(prevStartStr);
  const { end: previousEnd } = getDhakaDayRange(prevEndStr);

  return {
    currentStart,
    currentEnd,
    previousStart,
    previousEnd,
    daysElapsed: day,
  };
}

export function formatDhakaDateTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: DHAKA_TZ,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(d);
}

export function formatDhakaDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: DHAKA_TZ,
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}
