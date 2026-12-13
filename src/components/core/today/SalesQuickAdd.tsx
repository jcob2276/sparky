import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { getTodayWarsaw, getWeekStartWarsaw } from '../../../lib/date';
import { useCloserTargets } from '../../../lib/closer/closerTargetsApi';
import { incrementCloserDay, type CountField } from '../../../lib/closer/closerIncrement';
import { closerKeys, goalSpineKeys } from '../../../lib/queryKeys';
import { notify } from '../../../lib/notify';
import { Pressable } from '../../ui/ControlPrimitives';
import { useWeekSalesSums } from '../salesNumbers/useWeekSalesSums';

/** Liczby sprzedaży jednym dotknięciem, z „Cofnij” na ostatnie dodanie. */
export default function SalesQuickAdd({ userId }: { userId: string }) {
  const client = useQueryClient();
  const today = getTodayWarsaw();
  const { sums, error } = useWeekSalesSums(userId, getWeekStartWarsaw(today));
  const targets = useCloserTargets(userId);
  const [last, setLast] = useState<{ field: CountField; date: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const change = async (field: CountField, date: string, delta: 1 | -1) => {
    setSaving(true);
    try {
      await incrementCloserDay(userId, date, field, delta);
      setLast(delta === 1 ? { field, date } : null);
      await Promise.all([
        client.invalidateQueries({ queryKey: closerKeys.all }),
        client.invalidateQueries({ queryKey: goalSpineKeys.all }),
      ]);
    } catch (err: unknown) {
      console.error('[today] sales increment failed:', err);
      notify('Nie udało się zapisać liczby.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const rows: Array<{ field: CountField; label: string; value: number; target: number }> = [
    { field: 'sales_calls', label: 'Rozmowy sprzedażowe', value: sums.salesCalls, target: targets.salesCalls },
    { field: 'appointments', label: 'Umówienia', value: sums.appointments, target: targets.appointments },
  ];

  return (
    <section className="day-card day-card--list">
      <div className="day-head"><h2 className="day-h2">Sprzedaż w tym tygodniu</h2></div>
      {error && <p className="day-meta day-orange">Nie udało się wczytać liczb.</p>}
      {rows.map((row) => (
        <div key={row.field} className="day-row !gap-3 !py-2">
          <div className="flex-1">
            <p className="day-body">{row.label}</p>
            <div className="day-track" role="progressbar" aria-label={row.label} aria-valuemin={0} aria-valuemax={row.target} aria-valuenow={Math.min(row.value, row.target)}>
              <div style={{ width: `${Math.min(100, (row.value / row.target) * 100)}%` }} />
            </div>
          </div>
          <p className="ui-num day-h2">{row.value}<span className="day-meta"> / {row.target}</span></p>
          <Pressable className="day-round" aria-label={`Dodaj: ${row.label}`} disabled={saving} onClick={() => { void change(row.field, today, 1); }}>
            <Plus size={20} aria-hidden="true" />
          </Pressable>
        </div>
      ))}
      {last && (
        <div role="status" className="day-undo">
          <span>{last.field === 'sales_calls' ? 'Dodano rozmowę' : 'Dodano umówienie'}</span>
          <Pressable className="min-h-11 px-3 font-semibold" disabled={saving} onClick={() => { void change(last.field, last.date, -1); }}>Cofnij</Pressable>
        </div>
      )}
    </section>
  );
}
