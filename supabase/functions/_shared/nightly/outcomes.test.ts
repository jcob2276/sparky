import { assertEquals } from 'https://deno.land/std@0.208.0/assert/mod.ts'
import { outcomeMetricColumn, scorePatternWindows } from './outcomes.ts'

const days = (start: string, values: Array<number | null>) =>
  values.map((value, i) => {
    const d = new Date(`${start}T12:00:00Z`)
    d.setUTCDate(d.getUTCDate() + i)
    return { date: d.toISOString().slice(0, 10), value }
  })

Deno.test('outcomeMetricColumn — aliasy i opis w wolnym tekście', () => {
  assertEquals(outcomeMetricColumn(null), 'execution_score')
  assertEquals(outcomeMetricColumn('hrv'), 'hrv_avg')
  assertEquals(outcomeMetricColumn('sleep_hours następnej nocy'), 'execution_score')
  assertEquals(outcomeMetricColumn('screen_time_min'), 'screen_time_min')
})

Deno.test('scorePatternWindows — wzorzec sprawdza się, gdy okno jest gorsze od bazowej, nie od progu 80%', () => {
  // Bazowo ~0.3, okno po 2026-11-01 ~0.1, okno po 2026-11-15 ~0.5.
  const facts = [
    ...days('2026-11-01', Array(10).fill(0.1)),
    ...days('2026-11-11', Array(4).fill(0.3)),
    ...days('2026-11-15', Array(10).fill(0.5)),
  ]
  const { baseline, windows } = scorePatternWindows(['2026-11-15', '2026-11-01', '2026-11-01'], facts, 'execution_score', '2026-12-08')
  assertEquals(Number(baseline!.toFixed(2)), 0.3)
  assertEquals(windows.map((w) => [w.occurredOn, w.endDate, w.held, w.resolved]), [
    ['2026-11-01', '2026-11-10', true, true],
    ['2026-11-15', '2026-11-24', false, true],
  ])
})

Deno.test('scorePatternWindows — metryki "mniej znaczy lepiej", brak danych i okno w toku', () => {
  const facts = [...days('2026-11-01', Array(10).fill(300)), ...days('2026-11-11', Array(10).fill(100))]
  const { windows } = scorePatternWindows(['2026-11-01', '2026-10-01', '2026-12-05'], facts, 'screen_time_min', '2026-12-08')
  assertEquals(windows.map((w) => [w.occurredOn, w.held, w.resolved]), [
    ['2026-10-01', null, true],
    ['2026-11-01', true, true],
    ['2026-12-05', null, false],
  ])

  const temp = scorePatternWindows(['2026-11-01'], [...days('2026-11-01', [-0.9, 0.9]), ...days('2026-11-20', [0.1, -0.1])], 'temp_deviation', '2026-12-08')
  assertEquals(temp.windows[0].held, true)
})
