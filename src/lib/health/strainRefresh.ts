import { invokeEdge } from '../supabase'
import { TIMEOUTS } from '../constants'
import { getTodayWarsaw, shiftDateStr } from '../date'
import { queryClient } from '../queryClient'
import { biometricsKeys, healthspanKeys, statsOverviewKeys } from '../queryKeys'

/** Obciążenie dnia wchodzi do okien kolejnych 28 dni (ACWR), więc tyle trzeba przeliczyć po korekcie. */
const DEPENDENT_DAYS = 28

const timers = new Map<string, ReturnType<typeof setTimeout>>()
const pending = new Map<string, Set<string>>()

/** Rozłączne, posortowane zakresy dni zależnych od zmienionych dat, bez przyszłości. */
export function strainRanges(dates: string[], today: string): Array<{ dateFrom: string; dateTo: string }> {
  const ranges: Array<{ dateFrom: string; dateTo: string }> = []
  for (const date of [...new Set(dates)].filter((d) => d && d <= today).sort()) {
    const end = shiftDateStr(date, DEPENDENT_DAYS)
    const dateTo = end > today ? today : end
    const last = ranges.at(-1)
    if (last && date <= shiftDateStr(last.dateTo, 1)) last.dateTo = dateTo
    else ranges.push({ dateFrom: date, dateTo })
  }
  return ranges
}

async function runStrainRecompute(userId: string, dates: string[]): Promise<void> {
  try {
    for (const range of strainRanges(dates, getTodayWarsaw())) {
      await invokeEdge('vanguard-nightly', {
        body: { userId, action: 'compute-daily-strain', ...range },
        signal: AbortSignal.timeout(TIMEOUTS.default),
      })
    }
    await Promise.all([biometricsKeys.all, healthspanKeys.all, statsOverviewKeys.all]
      .map((queryKey) => queryClient.invalidateQueries({ queryKey })))
  } catch (e: unknown) {
    console.warn('[strainRefresh] Failed to run strain recompute:', e)
  }
}

/** Debounced strain recompute after food/workout changes — collects every affected day. */
export function scheduleStrainRecompute(userId: string, dates: string[]): void {
  const days = pending.get(userId) ?? new Set<string>()
  for (const date of dates) days.add(date)
  pending.set(userId, days)
  clearTimeout(timers.get(userId))
  timers.set(
    userId,
    setTimeout(() => {
      timers.delete(userId)
      pending.delete(userId)
      void runStrainRecompute(userId, [...days])
    }, 5000),
  )
}
