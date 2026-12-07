import { invalidateWorldStateDays } from '../worldStateApi'
import { scheduleStrainRecompute } from './strainRefresh'
import { scheduleTrainingLoadAnalysis } from './trainingInsight'

/** Po zapisie, edycji, przeniesieniu lub usunięciu treningu: podaj wszystkie dotknięte dni. */
export function scheduleWorkoutRefresh(userId: string, dates: Array<string | null | undefined>): void {
  const days = [...new Set(dates.filter((date): date is string => Boolean(date)))]
  if (!days.length) return
  void invalidateWorldStateDays(userId, days)
  scheduleTrainingLoadAnalysis(userId, days[days.length - 1])
  scheduleStrainRecompute(userId, days)
}
