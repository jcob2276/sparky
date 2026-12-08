/**
 * Monthly review — spine layer between sprint (12w) and weekly.
 */
import { format, parseISO, startOfMonth, subMonths } from 'date-fns';
import { pl } from 'date-fns/locale';

import { getTodayWarsaw } from '../date';
import type { Tables } from '../database.types';

export type MonthlyReviewRow = Tables<'monthly_reviews'>;

export function monthLabel(monthStart: string): string {
  return format(parseISO(`${monthStart}T12:00:00`), 'LLLL yyyy', { locale: pl });
}

export function calendarMonthStart(today: string = getTodayWarsaw()): string {
  return format(startOfMonth(parseISO(`${today}T12:00:00`)), 'yyyy-MM-dd');
}

/** Review row that carries theme for the current calendar month (set when closing prior month). */
export function monthThemeSourceStart(today: string = getTodayWarsaw()): string {
  return format(startOfMonth(subMonths(parseISO(`${today}T12:00:00`), 1)), 'yyyy-MM-dd');
}
