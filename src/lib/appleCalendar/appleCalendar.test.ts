import { describe, it, expect } from 'vitest';
import { createDateInterval, intervalsIntersect, isDateInWeekend, dateIntervalOfWeekend } from './appleDateInterval';
import { parseEKRecurrenceRule } from './appleRecurrenceEngine';
import { computeEventColumns } from './appleEventLayoutEngine';
import { formatAlarmLabel } from './appleAlarmEngine';

describe('appleDateInterval Engine', () => {
  it('creates intervals and detects overlap', () => {
    const a = createDateInterval('2026-08-02T10:00:00Z', '2026-08-02T14:00:00Z');
    const b = createDateInterval('2026-08-02T12:00:00Z', '2026-08-02T16:00:00Z');
    const c = createDateInterval('2026-08-02T15:00:00Z', '2026-08-02T17:00:00Z');

    expect(intervalsIntersect(a, b)).toBe(true);
    expect(intervalsIntersect(a, c)).toBe(false);
  });

  it('parses custom weekly recurrence rules', () => {
    const parsed = parseEKRecurrenceRule('RRULE:FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,WE,FR');

    expect(parsed?.frequency).toBe('weekly');
    expect(parsed?.interval).toBe(2);
    expect(parsed?.daysOfWeek).toEqual(['MO', 'WE', 'FR']);
  });

  it('identifies weekends correctly', () => {
    expect(isDateInWeekend('2026-08-01')).toBe(true); // Saturday
    expect(isDateInWeekend('2026-08-02')).toBe(true); // Sunday
    expect(isDateInWeekend('2026-08-03')).toBe(false); // Monday

    const weekend = dateIntervalOfWeekend('2026-08-03');
    expect(isDateInWeekend(weekend.start)).toBe(true);
    expect(isDateInWeekend(weekend.end)).toBe(true);
  });
});

describe('appleEventLayoutEngine (EKEventLayout)', () => {
  it('computes side-by-side columns for overlapping events', () => {
    const events = [
      { id: '1', event_id: '1', summary: 'Spotkanie A', start_time: '2026-08-02T10:00:00Z', end_time: '2026-08-02T11:30:00Z', category: 'praca' },
      { id: '2', event_id: '2', summary: 'Spotkanie B', start_time: '2026-08-02T10:30:00Z', end_time: '2026-08-02T11:15:00Z', category: 'praca' },
      { id: '3', event_id: '3', summary: 'Obiad C', start_time: '2026-08-02T12:00:00Z', end_time: '2026-08-02T13:00:00Z', category: 'praca' },
    ];

    const positioned = computeEventColumns(events);

    expect(positioned.length).toBe(3);

    const evA = positioned.find((e) => e.id === '1')!;
    const evB = positioned.find((e) => e.id === '2')!;
    const evC = positioned.find((e) => e.id === '3')!;

    expect(evA.totalColumns).toBe(2);
    expect(evB.totalColumns).toBe(2);
    expect(evA.columnIndex).not.toBe(evB.columnIndex);
    expect(evA.widthPercent).toBe(50);
    expect(evB.widthPercent).toBe(50);

    expect(evC.totalColumns).toBe(1);
    expect(evC.widthPercent).toBe(100);
  });
});

describe('appleAlarmEngine (EKAlarm)', () => {
  it('formats alarm offset labels in Polish', () => {
    expect(formatAlarmLabel(0)).toBe('W momencie wydarzenia');
    expect(formatAlarmLabel(15)).toBe('15 minut przed');
    expect(formatAlarmLabel(60)).toBe('1 godzina przed');
    expect(formatAlarmLabel(1440)).toBe('1 dzień przed');
    expect(formatAlarmLabel(-1)).toBe('Brak przypomnienia');
  });
});
