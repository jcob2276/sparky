import { describe, expect, it } from 'vitest';
import { buildTodayBrief, type BriefInput, type BriefTask } from './todayBrief';

// 2026-12-11, Warszawa = UTC+1
const at = (time: string, day = '2026-12-11') => Date.parse(`${day}T${time}:00+01:00`);
const event = (summary: string, from: string, to: string, day?: string) => ({
  summary, start_time: new Date(at(from, day)).toISOString(), end_time: new Date(at(to, day)).toISOString(),
});
const task = (title: string, patch: Partial<BriefTask> = {}): BriefTask => ({
  id: title, title, status: 'open', is_important: false, due_date: null, scheduled_time: null, ...patch,
});
const input = (patch: Partial<BriefInput> = {}): BriefInput => ({
  nowMs: at('09:00'), today: '2026-12-11', events: [], tomorrowEvents: [], tasks: [], wins: [], sleep: null, ...patch,
});

describe('buildTodayBrief', () => {
  it('w trakcie wydarzenia mówi, co potem, bez przycisków', () => {
    const brief = buildTodayBrief(input({ events: [event('Wykład', '08:00', '10:00')], tasks: [task('raport')] }));
    expect(brief.text).toBe('Trwa „Wykład” do 10:00. Potem „raport”.');
    expect(brief.task).toBeNull();
  });

  it('zapowiada wydarzenie w ciągu pół godziny i pomija całodniowe', () => {
    const brief = buildTodayBrief(input({
      events: [event('Urlop', '00:00', '23:59'), event('Call', '09:20', '10:00')],
    }));
    expect(brief.text).toBe('Za 20 min: „Call”.');
  });

  it('wybiera zaległe ważne i pozwala przełożyć tylko bez godziny', () => {
    const tasks = [task('zwykłe', { due_date: '2026-12-09' }), task('ważne', { due_date: '2026-12-10', is_important: true })];
    const brief = buildTodayBrief(input({ tasks, events: [event('Rozmowa', '20:00', '21:00')] }));
    expect(brief.text).toBe('Do 20:00 masz 11 h wolne. Zaległe „ważne”, zacznij od tego.');
    expect(brief.canPostpone).toBe(true);
    const scheduled = buildTodayBrief(input({ tasks: [task('o 8', { due_date: '2026-12-11', scheduled_time: '2026-12-11T07:00:00Z' })] }));
    expect(scheduled.canPostpone).toBe(false);
  });

  it('po słabej nocy każe zwolnić tylko przed 14', () => {
    const sleep = { sleep_score: 59, readiness_score: 69 };
    expect(buildTodayBrief(input({ sleep })).text).toContain('Dziś lżej (sen 59, gotowość 69).');
    expect(buildTodayBrief(input({ sleep, nowMs: at('15:00') })).text).not.toContain('lżej');
  });

  it('wieczorem podsumowuje dzień i jutro', () => {
    const brief = buildTodayBrief(input({
      nowMs: at('21:00'),
      wins: [{ title: 'trening', done: true }, { title: 'nauka', done: false }, { title: ' ', done: false }],
      tomorrowEvents: [event('Trening', '08:00', '09:00', '2026-12-12')],
    }));
    expect(brief.text).toBe('1 z 2 zwycięstw. Jutro start o 08:00, 1 wydarzenie.');
  });

  it('w nocy każe spać, a bez zadań mówi o brakujących zwycięstwach', () => {
    expect(buildTodayBrief(input({ nowMs: at('02:00') })).text).toBe('Pora spać.');
    expect(buildTodayBrief(input({ wins: [{ title: 'trening', done: false }] })).text)
      .toBe('Zadania czyste. Do wygranego dnia brakuje 1 z 1.');
  });
});
