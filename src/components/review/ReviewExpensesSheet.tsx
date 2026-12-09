import { useState } from 'react';
import { ControlInput, Pressable } from '../ui/ControlPrimitives';
import { categoryLabel } from '../../lib/finance/expenseCategoryLabel';
import { Check } from 'lucide-react';
import { invokeEdge, supabase } from '../../lib/supabase';
import { notify } from '../../lib/notify';
import type { ReviewExpenseItem } from '../../lib/goal/reviewCycle.data';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Sheet from '../ui/Sheet';
import { ToggleChip } from '../ui/ToggleChip';
import { errorMessage } from '../../lib/errorMessage';

const EXPENSE_CATEGORIES = [
  'zakupy_spozywcze',
  'jedzenie_na_miescie',
  'transport',
  'zakupy',
  'zdrowie',
  'sport',
  'subskrypcje',
  'rozrywka',
  'dom',
  'telekom',
  'oplaty',
  'przelewy_do_osob',
  'inne',
] as const;


/** Szuflada dodawania ręcznego wydatku przypisanego do zamykanego tygodnia. */
export function AddExpenseSheet({
  open,
  onOpenChange,
  userId,
  weekStart,
  weekEnd,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
  weekStart: string;
  weekEnd: string;
  onSaved: () => void;
}) {
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<string>('zakupy_spozywcze');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(weekEnd);
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(amount.replace(',', '.'));
    if (!Number.isFinite(numeric) || numeric <= 0) {
      notify('Podaj kwotę większą od zera', 'error');
      return;
    }
    setSaving(true);
    try {
      const { error } = await supabase.rpc('add_finance_cash_entry', {
        p_kind: 'expense',
        p_amount: numeric,
        p_category: category,
        p_note: note.trim(),
        p_date: date || weekEnd,
      });
      if (error) throw new Error(error.message);
      notify('Dodano wydatek', 'success');
      setAmount('');
      setNote('');
      onOpenChange(false);
      onSaved();
    } catch (err) {
      notify(errorMessage(err, 'Nie udało się zapisać wydatku'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="Dodaj wydatek z tygodnia" side="bottom" compact aboveFullscreen>
      <form onSubmit={(e) => void submit(e)} className="space-y-4 pb-2">
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <label htmlFor="review-expense-amount" className="block text-2xs font-bold text-text-muted">
              Kwota (zł)
            </label>
            <Input
              id="review-expense-amount"
              type="number"
              step="0.01"
              min="0.01"
              inputMode="decimal"
              placeholder="np. 45"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="review-expense-date" className="block text-2xs font-bold text-text-muted">
              Data
            </label>
            <Input
              id="review-expense-date"
              type="date"
              min={weekStart}
              max={weekEnd}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="block text-2xs font-bold text-text-muted">Kategoria</span>
          <div className="flex flex-wrap gap-1.5">
            {EXPENSE_CATEGORIES.map((cat) => (
              <ToggleChip key={cat} active={category === cat} onClick={() => setCategory(cat)}>
                {categoryLabel(cat)}
              </ToggleChip>
            ))}
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor="review-expense-note" className="block text-2xs font-bold text-text-muted">
            Opis (opcjonalnie)
          </label>
          <Input
            id="review-expense-note"
            type="text"
            placeholder="np. kawa, taksówka, zakupy"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

        <Button type="submit" variant="primary" className="w-full" disabled={saving || !userId}>
          {saving ? 'Zapisuję…' : 'Zapisz wydatek'}
        </Button>
      </form>
    </Sheet>
  );
}

/** Szuflada szybkiej kategoryzacji transakcji w wybranej kategorii (np. do_sprawdzenia). */
export function CategoryTriageSheet({
  category,
  items,
  onClose,
  onCategorized,
}: {
  category: string | null;
  items: ReviewExpenseItem[];
  onClose: () => void;
  onCategorized: (txId: string, newCategory: string) => void;
}) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [remember, setRemember] = useState(true);

  const filtered = category
    ? items.filter((tx) => (tx.category?.trim() || 'Inne') === category)
    : [];

  const assign = async (txId: string, newCategory: string) => {
    setBusyId(txId);
    try {
      await invokeEdge('bank-sync', {
        body: { action: 'set_category', transactionId: txId, category: newCategory, remember },
      });
      onCategorized(txId, newCategory);
      notify(`Przypisano: ${categoryLabel(newCategory)}`, 'success');
    } catch (err) {
      notify(errorMessage(err, 'Nie udało się zmienić kategorii'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Sheet
      open={category !== null}
      onOpenChange={(open) => { if (!open) onClose(); }}
      title={`Transakcje: ${categoryLabel(category)} (${filtered.length})`}
      side="bottom"
      compact
      aboveFullscreen
    >
      <div className="space-y-3 pb-2">
        <label className="flex items-center gap-2 text-2xs text-text-secondary">
          <ControlInput
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            className="rounded border-border-custom"
          />
          Zapamiętaj regułę dla tego odbiorcy na przyszłość
        </label>

        {filtered.length === 0 ? (
          <p className="flex items-center gap-1.5 rounded-lg bg-success/10 p-3 text-xs font-semibold text-success">
            <Check size={14} /> Brak transakcji w tej kategorii.
          </p>
        ) : (
          <div className="max-h-[55vh] space-y-2.5 overflow-y-auto pr-1">
            {filtered.map((tx) => (
              <div key={tx.id} className="space-y-2 rounded-lg border border-border-custom/60 bg-surface-2/40 p-2.5">
                <div className="flex items-start justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <span className="block truncate font-semibold text-text-primary">{tx.title}</span>
                    {tx.date && <span className="text-2xs text-text-muted">{tx.date}</span>}
                  </div>
                  <span className="shrink-0 font-bold tabular-nums text-text-primary">
                    {tx.amount.toLocaleString('pl-PL')} zł
                  </span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {EXPENSE_CATEGORIES.map((cat) => (
                    <Pressable
                      key={cat}
                      type="button"
                      disabled={busyId === tx.id}
                      onClick={() => void assign(tx.id, cat)}
                      className={`rounded-full px-2 py-0.5 text-2xs font-medium transition-colors ${
                        tx.category === cat
                          ? 'bg-primary text-white'
                          : 'bg-surface text-text-secondary hover:bg-primary/15 hover:text-primary'
                      } disabled:opacity-50`}
                    >
                      {categoryLabel(cat)}
                    </Pressable>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Sheet>
  );
}
