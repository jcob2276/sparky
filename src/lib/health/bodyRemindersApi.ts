import { useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../supabase';
import { getTodayWarsaw, shiftDateStr } from '../date';
import { mergeBodyMetricSavePayload } from './bodyMetrics';
import { upsertBodyMetrics } from './bodyMetricsApi';
import { bodyReminders, type BodyReminderRow } from './bodyReminders';
import { BODY_REMINDERS_KEY as KEY, invalidateBodyMetricsConsumers } from './bodyMetricsCache';
import type { TablesInsert } from '../database.types';

const HISTORY_DAYS = 120;
export type BodyEntryInput = Record<'weight' | 'waist' | 'neck' | 'chest' | 'belly' | 'hips' | 'thigh' | 'biceps_l' | 'calf', string>;

const num = (value: unknown): number | null => (value == null || value === '' || Number.isNaN(Number(value)) ? null : Number(value));

async function fetchRows(userId: string): Promise<BodyReminderRow[]> {
  const since = shiftDateStr(getTodayWarsaw(), -HISTORY_DAYS);
  const { data, error } = await supabase
    .from('body_metrics')
    .select('date, weight, waist, neck, chest, belly, hips, thigh, biceps_l, calf, photo_path')
    .eq('user_id', userId)
    .gte('date', since)
    .order('date', { ascending: false });
  if (error) throw error;
  return (data ?? []).flatMap((r) => (r.date ? [{
    date: r.date, weight: num(r.weight), waist: num(r.waist), neck: num(r.neck), chest: num(r.chest),
    belly: num(r.belly), hips: num(r.hips), thigh: num(r.thigh), biceps_l: num(r.biceps_l), calf: num(r.calf),
    photo_path: typeof (r as { photo_path?: unknown }).photo_path === 'string' ? (r as { photo_path: string }).photo_path : null,
  }] : []));
}

/** Przypomnienia o pomiarach (waga co 3 dni, obwody co 3 tygodnie) liczone z historii `body_metrics`. */
export function useBodyReminders(userId: string | undefined) {
  const query = useQuery({ queryKey: [KEY, userId], enabled: Boolean(userId), staleTime: 60_000, queryFn: () => fetchRows(userId as string) });
  const today = getTodayWarsaw();
  const reminders = useMemo(() => (query.data ? bodyReminders(query.data, today) : []), [query.data, today]);
  const todayRow = useMemo(() => (query.data ?? []).find((r) => r.date === today) ?? null, [query.data, today]);
  return { reminders, rows: query.data ?? [], todayRow, loading: query.isLoading };
}

export function useSaveBodyEntry(userId: string | undefined, rows: BodyReminderRow[]) {
  const queryClient = useQueryClient();
  return async (input: BodyEntryInput, photoFile?: File | null): Promise<boolean> => {
    if (!userId) return false;
    const today = getTodayWarsaw();
    const existingToday = rows.find((r) => r.date === today) ?? null;
    const payload = mergeBodyMetricSavePayload(today, userId, existingToday, input);
    if (!payload && !photoFile) return false;

    const finalPayload: Record<string, unknown> = payload ?? { user_id: userId, date: today };
    if (photoFile) {
      const ext = (photoFile.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
      const path = `${userId}/${today}-${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage.from('body-photos').upload(path, photoFile, { upsert: true });
      if (uploadError) throw uploadError;
      finalPayload.photo_path = path;
    } else if (existingToday?.photo_path) {
      finalPayload.photo_path = existingToday.photo_path;
    }

    await upsertBodyMetrics(finalPayload as TablesInsert<'body_metrics'>);
    await invalidateBodyMetricsConsumers(queryClient, userId);
    return true;
  };
}
