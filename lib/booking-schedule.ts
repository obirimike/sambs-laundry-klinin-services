const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Extracts a YYYY-MM-DD calendar date string in UTC from a Date or ISO string.
 */
export function toDateInputValue(
  value: Date | string | null | undefined
): string {
  if (!value) return "";
  if (typeof value === "string") {
    const match = value.match(/^(\d{4}-\d{2}-\d{2})/);
    if (match) return match[1];
  }
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";

  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Adds a whole number of days to a YYYY-MM-DD string using UTC calendar math.
 */
export function addDaysToDateString(dateStr: string, days: number): string {
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return "";
  const [, y, m, d] = match;
  const utc = Date.UTC(Number(y), Number(m) - 1, Number(d) + days, 12, 0, 0);
  return toDateInputValue(new Date(utc));
}

/**
 * Parses a YYYY-MM-DD string into a UTC noon Date (returns null if invalid).
 */
export function parseUtcNoonDate(dateStr: string): Date | null {
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const date = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  const valid =
    Number.isFinite(date.getTime()) &&
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day;

  return valid ? date : null;
}

/**
 * Computes the inclusive number of days between startDate and endDate.
 * Single-day bookings (or missing/same endDate) return 1.
 */
export function getBookingDurationDays(
  startDate: Date | string,
  endDate?: Date | string | null
): number {
  const startKey = toDateInputValue(startDate);
  const endKey = toDateInputValue(endDate);
  if (!startKey || !endKey) return 1;

  const startUtc = parseUtcNoonDate(startKey);
  const endUtc = parseUtcNoonDate(endKey);
  if (!startUtc || !endUtc) return 1;

  const diffDays = Math.round(
    (endUtc.getTime() - startUtc.getTime()) / MS_PER_DAY
  );
  return diffDays >= 1 ? diffDays + 1 : 1;
}

export function isMultiDayBooking(
  startDate: Date | string,
  endDate?: Date | string | null
): boolean {
  return getBookingDurationDays(startDate, endDate) > 1;
}

export function formatBookingDate(
  value: Date | string,
  style: "short" | "long" | "weekday" = "short"
): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return String(value);

  const options: Intl.DateTimeFormatOptions =
    style === "long"
      ? { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }
      : style === "weekday"
        ? {
            weekday: "short",
            day: "numeric",
            month: "short",
            year: "numeric",
            timeZone: "UTC",
          }
        : { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" };

  return new Intl.DateTimeFormat("en-GH", options).format(date);
}

/**
 * Formats a booking schedule date or date range.
 * Example single day: "10 Dec 2026"
 * Example multi-day: "10 Dec 2026 – 12 Dec 2026 (3 days)"
 */
export function formatBookingDateRange(
  startDate: Date | string,
  endDate?: Date | string | null,
  options?: {
    style?: "short" | "long" | "weekday";
    includeDuration?: boolean;
  }
): string {
  const style = options?.style ?? "short";
  const includeDuration = options?.includeDuration ?? true;
  const days = getBookingDurationDays(startDate, endDate);
  const startFormatted = formatBookingDate(startDate, style);

  if (days <= 1 || !endDate) {
    return startFormatted;
  }

  const endFormatted = formatBookingDate(endDate, style);
  const rangeText = `${startFormatted} – ${endFormatted}`;
  return includeDuration ? `${rangeText} (${days} days)` : rangeText;
}
