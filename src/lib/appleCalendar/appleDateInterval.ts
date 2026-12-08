/**
 * @module appleDateInterval
 * @role Implements Apple Foundation `Calendar` and `DateInterval` specifications:
 *       - DateInterval representations and overlap/intersection math
 *       - Weekend calculation (`isDateInWeekend`, `dateIntervalOfWeekend`, `nextWeekend`)
 *       - Calendrical ordinality and date component diffing
 */

export interface DateInterval {
  start: Date;
  end: Date;
}

/**
 * Creates a DateInterval object from two dates or ISO strings.
 */
export function createDateInterval(start: Date | string, end: Date | string): DateInterval {
  const startDate = typeof start === 'string' ? new Date(start) : start;
  const endDate = typeof end === 'string' ? new Date(end) : end;

  if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
    throw new Error(`Invalid date interval bounds: start=${start}, end=${end}`);
  }

  if (startDate > endDate) {
    return { start: endDate, end: startDate };
  }

  return { start: startDate, end: endDate };
}

/**
 * Checks if two DateIntervals overlap (Apple `DateInterval.intersects`).
 */
export function intervalsIntersect(a: DateInterval, b: DateInterval): boolean {
  return a.start.getTime() < b.end.getTime() && a.end.getTime() > b.start.getTime();
}

/**
 * Returns true if a given date falls on a weekend (Saturday or Sunday).
 * (Apple `Calendar.isDateInWeekend`).
 */
export function isDateInWeekend(date: Date | string): boolean {
  const d = typeof date === 'string' ? new Date(date) : date;
  const day = d.getDay();
  return day === 0 || day === 6; // Sunday=0, Saturday=6
}

/**
 * Returns the DateInterval of the weekend containing the given date.
 * (Apple `Calendar.dateIntervalOfWeekend`).
 */
export function dateIntervalOfWeekend(date: Date | string): DateInterval {
  const d = typeof date === 'string' ? new Date(date) : new Date(date);
  const day = d.getDay();

  // Calculate Saturday 00:00:00 as start of weekend
  const satOffset = day === 0 ? -1 : 6 - day;
  const sat = new Date(d.getFullYear(), d.getMonth(), d.getDate() + satOffset, 0, 0, 0, 0);

  // Calculate Sunday 23:59:59.999 as end of weekend
  const sun = new Date(sat.getFullYear(), sat.getMonth(), sat.getDate() + 1, 23, 59, 59, 999);

  return { start: sat, end: sun };
}
