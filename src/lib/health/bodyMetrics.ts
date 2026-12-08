/** Trend i zapis pomiarów; scalanie, Navy i BMI są w `@vanguard/domain`. */
import { type BodyMetricRow } from '@vanguard/domain'

function num(v: unknown): number | null {
  if (v == null || v === '') return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

export function bodyTrend(
  rows: BodyMetricRow[],
  field: 'weight' | 'waist',
): { cur: number; prev: number } | null {
  const withValue = [...rows]
    .filter((r) => num(r[field]) != null)
    .sort((a, b) => String(a.date ?? '').localeCompare(String(b.date ?? '')))
  if (withValue.length < 2) return null
  const cur = num(withValue[withValue.length - 1][field])!
  const prev = num(withValue[withValue.length - 2][field])!
  return { cur, prev }
}

/** Przy upsercie dzisiejszego wiersza — nie nadpisuj pól null wartościami z formularza. */
export function mergeBodyMetricSavePayload(
  today: string,
  userId: string,
  existingToday: BodyMetricRow | null | undefined,
  input: Record<'weight' | 'waist' | 'neck' | 'chest' | 'belly' | 'hips' | 'thigh' | 'biceps_l' | 'calf', string>,
): Record<string, unknown> | null {
  const fields = ['weight', 'waist', 'neck', 'chest', 'belly', 'hips', 'thigh', 'biceps_l', 'calf'] as const
  const out: Record<string, unknown> = { user_id: userId, date: today }
  let anyNew = false

  for (const key of fields) {
    const raw = input[key]
    if (raw !== '') {
      const parsed = num(raw)
      if (parsed != null) {
        out[key] = parsed
        anyNew = true
      }
    } else if (existingToday && num(existingToday[key as keyof BodyMetricRow]) != null) {
      out[key] = num(existingToday[key as keyof BodyMetricRow])
    }
  }

  return anyNew || existingToday ? out : null
}
