import { useState } from 'react';
import { Pressable } from '../ui/ControlPrimitives';
import { Mic, Plus } from 'lucide-react';
import type { ReviewContext } from '../../lib/goal/reviewCycle.data';
import Button from '../ui/Button';
import { CategoryTriageSheet } from './ReviewExpensesSheet';
import { categoryLabel } from '../../lib/finance/expenseCategoryLabel';

const SECTION = 'space-y-3 pt-3 border-t border-border-custom/40 animate-fadeIn';

export function ExpensesDetail({
  expenses,
  onAddExpense,
  onCategorized,
}: {
  expenses: NonNullable<ReviewContext['expenses']>;
  onAddExpense?: () => void;
  onCategorized?: (txId: string, newCategory: string) => void;
}) {
  const [triageCategory, setTriageCategory] = useState<string | null>(null);
  const total = Math.max(1, expenses.total);
  const items = expenses.items ?? expenses.topExpenses;

  return (
    <div className={SECTION}>
      {expenses.categories.length > 0 && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-2xs font-bold text-text-primary">Główne kategorie wydatków:</span>
            {onAddExpense && (
              <Button variant="ghost" size="sm" onClick={onAddExpense} icon={<Plus size={12} />} className="text-2xs">
                Dodaj wydatek
              </Button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {expenses.categories.map((c) => {
              const needsReview = c.category === 'do_sprawdzenia';
              const interactive = Boolean(onCategorized && items.length > 0);
              return (
                <Pressable
                  key={c.category}
                  type="button"
                  disabled={!interactive}
                  onClick={() => { if (interactive) setTriageCategory(c.category); }}
                  className={`rounded-lg p-2 text-left text-2xs transition-colors ${
                    needsReview
                      ? 'border border-warning/40 bg-warning/10 hover:bg-warning/20'
                      : 'bg-surface-2/50 hover:bg-surface-2'
                  } disabled:cursor-default`}
                >
                  <div className="flex justify-between font-semibold text-text-primary">
                    <span className="truncate">{categoryLabel(c.category)}</span>
                    <span>{c.total.toLocaleString('pl-PL')} zł</span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-2xs text-text-muted">
                    <span>{c.count} trans.{needsReview ? ' · przypisz' : ''}</span>
                    <span>{Math.round((c.total / total) * 100)}%</span>
                  </div>
                </Pressable>
              );
            })}
          </div>
        </div>
      )}

      {expenses.topExpenses.length > 0 && (
        <div className="space-y-1">
          <span className="text-2xs font-bold text-text-primary">Największe pojedyncze wydatki:</span>
          <div className="space-y-1">
            {expenses.topExpenses.map((tx) => (
              <div key={tx.id} className="flex items-center justify-between rounded bg-surface-2/40 px-2 py-1 text-2xs">
                <div className="truncate pr-2">
                  <span className="font-medium text-text-primary">{tx.title}</span>
                  {tx.date && <span className="ml-1.5 text-2xs text-text-muted">({tx.date})</span>}
                </div>
                <span className="shrink-0 font-semibold text-text-primary">{tx.amount.toLocaleString('pl-PL')} zł</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {onCategorized && (
        <CategoryTriageSheet
          category={triageCategory}
          items={items}
          onClose={() => setTriageCategory(null)}
          onCategorized={onCategorized}
        />
      )}
    </div>
  );
}

export function VoiceDetail({ entries }: { entries: NonNullable<ReviewContext['voiceHighlights']> }) {
  return (
    <div className={SECTION}>
      <span className="flex items-center gap-1.5 text-2xs font-bold text-text-primary">
        <Mic size={12} className="text-primary" /> Ostatnie notatki ze strumienia:
      </span>
      <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
        {entries.map((entry) => (
          <div key={entry.id} className="space-y-1 rounded-lg bg-surface-2/40 p-2 text-2xs">
            <p className="whitespace-pre-line italic leading-relaxed text-text-primary">"{entry.content}"</p>
            {entry.createdAt && (
              <span className="block text-2xs text-text-muted">{entry.createdAt.slice(0, 16).replace('T', ' ')}</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
