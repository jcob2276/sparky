import { beforeEach, describe, expect, it, vi } from 'vitest';

type Call = { table: string; op: string; args: unknown[] };
const calls: Call[] = [];
let results: Record<string, { data?: unknown; error: unknown }> = {};

function chain(table: string) {
  const builder: Record<string, unknown> = {};
  const record = (op: string) => (...args: unknown[]) => { calls.push({ table, op, args }); return builder; };
  for (const op of ['select', 'insert', 'delete', 'eq', 'order', 'limit', 'single']) builder[op] = record(op);
  builder.then = (resolve: (value: unknown) => void) => {
    const ops = calls.filter((call) => call.table === table).map((call) => call.op);
    const key = `${table}:${ops.includes('delete') ? 'delete' : ops.includes('insert') ? 'insert' : 'select'}`;
    resolve(results[key] ?? { data: null, error: null });
  };
  return builder;
}

vi.mock('../supabase', () => ({ supabase: { from: (table: string) => chain(table) } }));

const api = await import('./medicalRecordsApi');

const row = {
  id: 'e1', user_id: 'u1', event_type: 'visit', occurred_on: '2026-12-01', title: 'Wizyta',
  specialty: null, provider: null, reason: null, summary: null, recommendations: null,
  follow_up_on: '2027-03-01', source_text: null, created_at: '2026-12-01T10:00:00Z',
};

describe('medicalRecordsApi', () => {
  beforeEach(() => { calls.length = 0; results = {}; });

  it('czyta zdarzenia tylko właściciela i mapuje pola', async () => {
    results['medical_events:select'] = { data: [row], error: null };
    const events = await api.fetchMedicalEvents('u1');
    expect(calls).toContainEqual({ table: 'medical_events', op: 'eq', args: ['user_id', 'u1'] });
    expect(events[0]).toMatchObject({ id: 'e1', userId: 'u1', eventType: 'visit', followUpOn: '2027-03-01' });
  });

  it('usuwa zdarzenie tylko w obrębie właściciela', async () => {
    await api.deleteMedicalEvent('u1', 'e1');
    expect(calls).toContainEqual({ table: 'medical_events', op: 'eq', args: ['id', 'e1'] });
    expect(calls).toContainEqual({ table: 'medical_events', op: 'eq', args: ['user_id', 'u1'] });
  });

  it('nie maskuje błędu odczytu pustą listą', async () => {
    results['medical_events:select'] = { data: null, error: new Error('RLS') };
    await expect(api.fetchMedicalEvents('u1')).rejects.toThrow('RLS');
  });

  it('wycofuje dokument, gdy zapis wyników się nie uda', async () => {
    results['medical_documents:insert'] = { data: { id: 'd1' }, error: null };
    results['medical_lab_results:insert'] = { error: new Error('constraint') };
    await expect(api.importMedicalLabResults({
      userId: 'u1', docName: 'Morfologia', resultDate: '2026-12-01',
      results: [{ marker_key: 'hgb', marker_name: 'Hemoglobina', value: 14.2, unit: 'g/dl', ref_low: 13, ref_high: 17, flag: null, category: null }],
    })).rejects.toThrow('constraint');
    const removal = calls.filter((call) => call.table === 'medical_documents' && call.op === 'eq');
    expect(removal).toEqual([
      { table: 'medical_documents', op: 'eq', args: ['id', 'd1'] },
      { table: 'medical_documents', op: 'eq', args: ['user_id', 'u1'] },
    ]);
  });
});
