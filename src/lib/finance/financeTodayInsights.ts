

export interface BudgetProgress {
  plan: number;
  spent: number;
  remaining: number;
  pct: number;
  overBudget: boolean;
}

export function buildBudgetProgress(input: {
  effectiveExpenses: number;
  spentThisMonth: number;
}): BudgetProgress | null {
  const plan = input.effectiveExpenses;
  const spent = input.spentThisMonth;
  if (plan <= 0 && spent <= 0) return null;

  const remaining = Math.max(0, plan - spent);
  const pct = plan > 0 ? Math.min(100, (spent / plan) * 100) : 0;
  const overBudget = plan > 0 && spent > plan;

  return { plan, spent, remaining, pct, overBudget };
}
