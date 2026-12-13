import { useQuery } from '@tanstack/react-query';
import { fetchDeviceUsage } from '../../../lib/deviceUsage';
import { getTodayWarsaw, shiftDateStr } from '../../../lib/date';
import { fetchBedtimes, fetchPortfolioDays } from '../../../lib/overviewApi';

export function useDeviceWeek(userId: string) {
  const today = getTodayWarsaw();
  return useQuery({
    queryKey: ['device-usage', userId, today],
    queryFn: () => fetchDeviceUsage(userId, shiftDateStr(today, -7)),
    enabled: Boolean(userId),
  });
}

export function useBedtimes(userId: string) {
  const today = getTodayWarsaw();
  return useQuery({
    queryKey: ['bedtimes', userId, today],
    queryFn: () => fetchBedtimes(userId, shiftDateStr(today, -6)),
    enabled: Boolean(userId),
  });
}

export function usePortfolioDays(userId: string) {
  const today = getTodayWarsaw();
  return useQuery({
    queryKey: ['portfolio-days', userId, today],
    queryFn: () => fetchPortfolioDays(userId, shiftDateStr(today, -30)),
    enabled: Boolean(userId),
  });
}
