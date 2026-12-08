import { assertEquals, assertStringIncludes } from 'https://deno.land/std@0.208.0/assert/mod.ts'
import { describeSynthesisGaps } from './synthesisFormatting.ts'

const days = ['2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']

Deno.test('describeSynthesisGaps — tydzień 11-29: mało refleksji nie blokuje, tylko trafia do promptu', () => {
  const gaps = describeSynthesisGaps({
    days,
    sleepDates: days,
    planDates: ['2026-11-29', '2026-11-30', '2026-12-02', '2026-12-03', '2026-12-05'],
    reflectionDates: ['2026-11-29', '2026-12-02'],
    frictionCount: 12,
    streamCount: 15,
  })
  assertEquals(gaps.empty, false)
  assertStringIncludes(gaps.note!, 'Refleksje wieczorne: 2 z 8 dni; bez wpisu: 11-30, 12-01, 12-03, 12-04, 12-05, 12-06')
  assertEquals(gaps.note!.includes('Plan dnia'), false)
  assertEquals(gaps.note!.includes('Sen'), false)
})

Deno.test('describeSynthesisGaps — pusty tydzień wstrzymuje, pełny nie ma notki', () => {
  assertEquals(describeSynthesisGaps({ days, sleepDates: [], planDates: [], reflectionDates: [], frictionCount: 0, streamCount: 0 }).empty, true)
  assertEquals(describeSynthesisGaps({ days, sleepDates: days, planDates: days, reflectionDates: days, frictionCount: 0, streamCount: 0 }), { empty: false, note: null })
})
