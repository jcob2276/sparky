/**
 * @function vanguard-mcp-server
 * @trigger Streamable HTTP MCP with Supabase OAuth / owner session, personal token or MCP_SERVER_SECRET bearer authentication
 * @role Sparky reads (health, training, nutrition, notes, habits, goals, journal, finance) and owner writes for MCP clients
 * @reads oura_daily_summary, daily_strain, workout_sessions, exercise_logs, strava_activities_clean, body_metrics, supplements, supplement_logs, daily_nutrition, nutrition_targets, daily_food_entries, vanguard_notes, habits, habit_logs, life_goals, goal_kpis, kpi_entries, weekly_reviews, monthly_reviews, vanguard_stream, finance_accounts, bank_accounts, bank_transactions, finance_portfolio_daily, finance_holdings, finance_subscriptions, finance_category_budgets, vanguard_world_state, oura_daily_summary, daily_wins, daily_win_tasks, vanguard_daily_aggregates, daily_strain, workout_sessions, strava_activities_clean, daily_nutrition, vanguard_calendar, sparky_mcp_access_tokens, sparky_mcp_task_requests, todo_items
 * @writes sparky_mcp_access_tokens, sparky_mcp_task_requests, todo_items, vanguard_notes, vanguard_stream, daily_food_entries (add_food_entry), habit_logs, supplement_logs, body_metrics
 * @consumer MCP clients
 * @status active
 */
import { getWarsawDateString } from "@vanguard/domain";
import { getVanguardUserId } from "../_shared/constants.ts";
import { createServiceClient } from "../_shared/supabase.ts";
import { fetchWorldState } from "../_shared/worldState.ts";
import { readCalendar } from "./calendar.ts";
import { createSparkyMcp } from "./server.ts";
import { sparkyTools } from "./tools/index.ts";
import {
  activeAccessToken,
  manageAccessTokens,
  ownerSession,
} from "./accessTokens.ts";

import {
  getTaskProposal,
  listOpenTasks,
  manageTaskProposals,
  proposeTask,
} from "./tasks.ts";

Deno.serve(createSparkyMcp({
  secret: () => Deno.env.get("MCP_SERVER_SECRET"),
  ownerSession,
  activeAccessToken,
  manageAccessTokens,
  tasks: {
    open: listOpenTasks,
    propose: proposeTask,
    get: getTaskProposal,
    manage: manageTaskProposals,
  },
  allowedOrigins: () => [
    "https://mysparky-os.vercel.app",
    ...(Deno.env.get("ALLOWED_ORIGINS") ?? "").split(",").map((origin) =>
      origin.trim()
    ).filter(Boolean),
  ],
  today: getWarsawDateString,
  tools: sparkyTools,
  oauth: () => {
    const base = Deno.env.get("SUPABASE_URL");
    return base
      ? {
        resource: `${base}/functions/v1/vanguard-mcp-server`,
        authorizationServer: `${base}/auth/v1`,
      }
      : undefined;
  },
  worldState: async (date) => ({
    ...await fetchWorldState(
      createServiceClient(),
      getVanguardUserId(),
      date,
      undefined,
      false,
      false,
    ),
  }),
  calendar: (date, includeTitles) =>
    readCalendar(
      createServiceClient(),
      getVanguardUserId(),
      date,
      includeTitles,
    ),
}));
