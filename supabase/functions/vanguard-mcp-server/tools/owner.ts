import { getVanguardUserId } from "../../_shared/constants.ts";
import { createServiceClient } from "../../_shared/supabase.ts";

/** Every Sparky MCP read and write is scoped to the single owner account. */
export function ownerDb() {
  return { db: createServiceClient(), userId: getVanguardUserId() };
}
