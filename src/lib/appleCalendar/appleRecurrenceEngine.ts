

type EKRecurrenceFrequency = 'daily' | 'weekly' | 'monthly' | 'yearly';

type EKWeekday = 'SU' | 'MO' | 'TU' | 'WE' | 'TH' | 'FR' | 'SA';

interface EKRecurrenceEnd {
  type: 'never' | 'endDate' | 'occurrenceCount';
  endDate?: string; // YYYY-MM-DD
  occurrenceCount?: number;
}

export interface EKRecurrenceRule {
  frequency: EKRecurrenceFrequency;
  interval: number; // e.g. 1 (every week), 2 (every 2 weeks)
  daysOfWeek?: EKWeekday[];
  dayOfMonth?: number;
  end: EKRecurrenceEnd;
}

/**
 * Parses an iCalendar RRULE array (or string) into a structured EKRecurrenceRule.
 */
export function parseEKRecurrenceRule(rules: string[] | string | null | undefined): EKRecurrenceRule | null {
  if (!rules) return null;
  const rawRule = Array.isArray(rules)
    ? rules.find((r) => r.startsWith('RRULE:'))?.slice(6)
    : rules.startsWith('RRULE:') ? rules.slice(6) : rules;

  if (!rawRule) return null;

  const parts = Object.fromEntries(
    rawRule.split(';').map((p) => {
      const [k, v = ''] = p.split('=');
      return [k.toUpperCase(), v];
    }),
  );

  const freqStr = parts.FREQ;
  if (!freqStr) return null;

  const frequency: EKRecurrenceFrequency =
    freqStr === 'DAILY' ? 'daily'
    : freqStr === 'WEEKLY' ? 'weekly'
    : freqStr === 'MONTHLY' ? 'monthly'
    : freqStr === 'YEARLY' ? 'yearly'
    : 'weekly';

  const interval = Math.max(1, parseInt(parts.INTERVAL || '1', 10));
  const daysOfWeek = parts.BYDAY ? (parts.BYDAY.split(',').filter(Boolean) as EKWeekday[]) : undefined;
  const dayOfMonth = parts.BYMONTHDAY ? parseInt(parts.BYMONTHDAY, 10) : undefined;

  let end: EKRecurrenceEnd = { type: 'never' };
  if (parts.UNTIL) {
    const rawUntil = parts.UNTIL.slice(0, 8); // YYYYMMDD
    if (rawUntil.length === 8) {
      end = {
        type: 'endDate',
        endDate: `${rawUntil.slice(0, 4)}-${rawUntil.slice(4, 6)}-${rawUntil.slice(6, 8)}`,
      };
    }
  } else if (parts.COUNT) {
    end = {
      type: 'occurrenceCount',
      occurrenceCount: parseInt(parts.COUNT, 10),
    };
  }

  return {
    frequency,
    interval,
    daysOfWeek,
    dayOfMonth,
    end,
  };
}
