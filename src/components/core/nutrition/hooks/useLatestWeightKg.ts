import { useQuery } from '@tanstack/react-query';
import { fetchLatestWeightKg } from '../../../../lib/health/bodyMetricsApi';

/** Ostatnia zapisana waga (kg); null, gdy jej nie ma albo jeszcze się wczytuje. */
export function useLatestWeightKg(userId: string | undefined): number | null {
  const { data } = useQuery({
    queryKey: ['latest-weight-kg', userId],
    queryFn: () => fetchLatestWeightKg(userId!),
    enabled: Boolean(userId),
    staleTime: 10 * 60_000,
  });
  return data ?? null;
}
