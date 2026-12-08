import { getWarsawDateString } from "@vanguard/domain";
import { z } from "npm:zod@4.4.3";
import { safeExecute } from "../../_shared/supabase.ts";
import { defineTool, page, rangeShape, resolveRange } from "../tool.ts";
import { ownerDb } from "./owner.ts";

const overview = defineTool({
  name: "get_finance_overview",
  title: "Finance overview",
  description:
    "Read account balances (manual and bank-synced), the latest investment portfolio valuation with positions, active subscriptions and monthly category budgets. Amounts are PLN unless a currency is given.",
  input: z.strictObject({}),
  run: async () => {
    const { db, userId } = ownerDb();
    const [accounts, bankAccounts, portfolio, holdings, subscriptions, budgets] =
      await Promise.all([
        safeExecute(
          db.from("finance_accounts").select(
            "name,balance,account_type,is_liquid,crypto_amount",
          ).eq("user_id", userId).order("sort_order"),
        ),
        safeExecute(
          db.from("bank_accounts").select(
            "id,name,currency,balance,balance_synced_at,transactions_synced_at",
          ).eq("user_id", userId).eq("hidden", false),
        ),
        safeExecute(
          db.from("finance_portfolio_daily").select("as_of,total_pln,by_class")
            .eq("user_id", userId).order("as_of", { ascending: false }).limit(1)
            .maybeSingle(),
        ),
        safeExecute(
          db.from("finance_holdings").select(
            "ticker,name,asset_class,quantity,avg_cost_pln,target_weight_pct",
          ).eq("user_id", userId).order("ticker"),
        ),
        safeExecute(
          db.from("finance_subscriptions").select(
            "name,amount_monthly,renewal_date,is_unused",
          ).eq("user_id", userId).eq("is_active", true).order("renewal_date"),
        ),
        safeExecute(
          db.from("finance_category_budgets").select("category,monthly_limit")
            .eq("user_id", userId).order("category"),
        ),
      ]);
    return {
      accounts,
      bank_accounts: bankAccounts,
      portfolio,
      holdings,
      subscriptions,
      budgets,
    };
  },
});

const transactions = defineTool({
  name: "list_transactions",
  title: "Bank transactions",
  description:
    "List synced bank transactions in a date range, newest first. Debits are negative amounts, credits positive. Optionally filter by category or counterparty text.",
  input: z.strictObject({
    ...rangeShape,
    category: z.string().trim().max(80).optional(),
    counterparty: z.string().trim().max(120).optional().describe(
      "Case-insensitive text in the counterparty name.",
    ),
    limit: z.int().min(1).max(500).optional().describe("Defaults to 200."),
  }),
  run: async ({ category, counterparty, limit = 200, ...dates }) => {
    const { from, to } = resolveRange(dates, getWarsawDateString());
    const { db, userId } = ownerDb();
    let request = db.from("bank_transactions").select(
      "booking_date,amount,currency,direction,counterparty_name,remittance,category,account_id",
    ).eq("user_id", userId).gte("booking_date", from).lte("booking_date", to);
    if (category) request = request.eq("category", category);
    if (counterparty) {
      request = request.ilike(
        "counterparty_name",
        `%${counterparty.replace(/[%_\\]/g, "\\$&")}%`,
      );
    }
    const rows = await safeExecute(
      request.order("booking_date", { ascending: false }).limit(limit + 1),
    );
    const { items, truncated } = page(rows, limit);
    return { from, to, transactions: items, truncated };
  },
});

export const financeTools = [overview, transactions];
