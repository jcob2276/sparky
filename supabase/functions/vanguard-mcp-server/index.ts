/**
 * @function vanguard-mcp-server
 * @trigger Streamable HTTP MCP with owner session or MCP_SERVER_SECRET bearer authentication
 * @role Sparky reads and task proposals requiring owner approval
 * @reads vanguard_world_state, oura_daily_summary, daily_wins, daily_win_tasks, vanguard_daily_aggregates, daily_strain, workout_sessions, strava_activities_clean, daily_nutrition, vanguard_calendar, sparky_mcp_access_tokens, sparky_mcp_task_requests, todo_items
 * @writes sparky_mcp_access_tokens, sparky_mcp_task_requests, todo_items (approved only)
 * @consumer MCP clients
 * @status active
 */
import { getWarsawDateString } from "@vanguard/domain";
import { getVanguardUserId } from "../_shared/constants.ts";
import { createServiceClient } from "../_shared/supabase.ts";
import { fetchWorldState } from "../_shared/worldState.ts";
import { readCalendar } from "./calendar.ts";
import { createSparkyMcp } from "./server.ts";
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
