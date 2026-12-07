import type { TaskProposalInput } from "./server.ts";
import { z } from "npm:zod@4.4.3";
import { getVanguardUserId } from "../_shared/constants.ts";
import { createServiceClient, safeExecute } from "../_shared/supabase.ts";

const actionColumns = "id,title,notes,due_date,status,task_id,created_at";
const decisionInput = z.strictObject({
  id: z.uuid(),
  decision: z.enum(["approved", "denied"]),
});

export async function listOpenTasks() {
  const rows = await safeExecute(
    createServiceClient().from("todo_items")
      .select("id,title,due_date,priority").eq("user_id", getVanguardUserId())
      .eq("status", "open").order("due_date", { nullsFirst: false }).order("id")
      .limit(51),
  );
  return { tasks: rows.slice(0, 50), truncated: rows.length > 50 };
}

export async function proposeTask(input: TaskProposalInput) {
  const db = createServiceClient();
  const payload = {
    user_id: getVanguardUserId(),
    request_id: input.request_id,
    title: input.title,
    notes: input.notes || null,
    due_date: input.due_date ?? null,
  };
  await safeExecute(
    db.from("sparky_mcp_task_requests").upsert(payload, {
      onConflict: "user_id,request_id",
      ignoreDuplicates: true,
    }),
  );
  const proposal = await safeExecute(
    db.from("sparky_mcp_task_requests")
      .select(actionColumns).eq("user_id", payload.user_id).eq(
        "request_id",
        input.request_id,
      ).single(),
  );
  if (
    proposal.title !== payload.title || proposal.notes !== payload.notes ||
    proposal.due_date !== payload.due_date
  ) {
    return {
      status: "request_id_conflict",
      message: "Use a new request_id for a different proposal.",
    };
  }
  return {
    ...proposal,
    approval_url: "https://mysparky-os.vercel.app/settings#settings-mcp",
  };
}

export async function getTaskProposal(id: string) {
  const action = await safeExecute(
    createServiceClient().from("sparky_mcp_task_requests")
      .select(actionColumns).eq("user_id", getVanguardUserId()).eq("id", id)
      .maybeSingle(),
  );
  return action ?? { id, status: "not_found" };
}

export async function manageTaskProposals(request: Request): Promise<Response> {
  const db = createServiceClient();
  const userId = getVanguardUserId();
  if (request.method === "GET") {
    const proposals = await safeExecute(
      db.from("sparky_mcp_task_requests").select(actionColumns)
        .eq("user_id", userId).eq("status", "pending").order("created_at", {
          ascending: false,
        }).limit(50),
    );
    return Response.json({ proposals });
  }
  if (request.method !== "POST") {
    return new Response(null, { status: 405, headers: { Allow: "GET, POST" } });
  }
  const result = decisionInput.safeParse(
    await request.json().catch(() => null),
  );
  if (!result.success) {
    return Response.json({ error: "Invalid decision" }, { status: 400 });
  }
  const proposal = await safeExecute(db.rpc("resolve_sparky_mcp_task", {
    p_user_id: userId,
    p_id: result.data.id,
    p_decision: result.data.decision,
  }));
  return proposal
    ? Response.json(proposal)
    : Response.json({ error: "Proposal not found" }, { status: 404 });
}
