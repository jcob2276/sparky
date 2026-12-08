import { z } from "npm:zod@4.4.3";
import { safeExecute } from "../../_shared/supabase.ts";
import { defineTool, requestId, ToolInputError } from "../tool.ts";
import { ownerDb } from "./owner.ts";

const taskFields = "id,title,notes,status,priority,due_date,completed_at";
const priority = z.enum(["low", "normal", "high", "urgent"]);

/** Inserts a row keyed by the client's request_id; a retry returns the stored row. */
export async function insertOnce(
  table: string,
  row: Record<string, unknown> & { id: string },
  fields: string,
) {
  const { db, userId } = ownerDb();
  await safeExecute(
    db.from(table).upsert({ ...row, user_id: userId }, {
      onConflict: "id",
      ignoreDuplicates: true,
    }),
  );
  const stored = await safeExecute(
    db.from(table).select(fields).eq("id", row.id).eq("user_id", userId)
      .maybeSingle(),
  );
  if (!stored) throw new ToolInputError("This request_id is already used.");
  return stored;
}

const createTask = defineTool({
  name: "create_task",
  title: "Create task",
  description:
    "Add an open task to the owner's Sparky task list. Reuse request_id when retrying.",
  write: "additive",
  input: z.strictObject({
    request_id: requestId,
    title: z.string().trim().min(1).max(200),
    notes: z.string().trim().max(2000).optional(),
    due_date: z.iso.date().optional().describe("Europe/Warsaw date."),
    priority: priority.optional().describe("Defaults to normal."),
  }),
  run: async (input) => ({
    task: await insertOnce("todo_items", {
      id: input.request_id,
      title: input.title,
      notes: input.notes ?? null,
      due_date: input.due_date ?? null,
      priority: input.priority ?? "normal",
      status: "open",
    }, taskFields),
  }),
});

const updateTask = defineTool({
  name: "update_task",
  title: "Update task",
  description:
    "Complete, reopen, drop or edit a task by id (from list_open_tasks). Completing a recurring task schedules its next occurrence.",
  write: "update",
  input: z.strictObject({
    id: z.uuid(),
    status: z.enum(["open", "done", "dropped"]).optional(),
    title: z.string().trim().min(1).max(200).optional(),
    notes: z.string().trim().max(2000).nullable().optional(),
    due_date: z.iso.date().nullable().optional(),
    priority: priority.optional(),
  }),
  run: async ({ id, ...changes }) => {
    if (Object.keys(changes).length === 0) {
      throw new ToolInputError("Provide at least one field to change.");
    }
    const { db, userId } = ownerDb();
    const patch: Record<string, unknown> = { ...changes };
    if (changes.status) {
      patch.completed_at = changes.status === "done"
        ? new Date().toISOString()
        : null;
    }
    const task = await safeExecute(
      db.from("todo_items").update(patch).eq("id", id).eq("user_id", userId)
        .select(taskFields).maybeSingle(),
    );
    return task ? { task } : { id, status: "not_found" };
  },
});

const createNote = defineTool({
  name: "create_note",
  title: "Create note",
  description:
    "Save a new note in Sparky Notes. Reuse request_id when retrying.",
  write: "additive",
  input: z.strictObject({
    request_id: requestId,
    title: z.string().trim().max(200).optional(),
    content: z.string().trim().min(1).max(50_000),
    tags: z.array(z.string().trim().min(1).max(40)).max(10).optional(),
  }),
  run: async (input) => ({
    note: await insertOnce("vanguard_notes", {
      id: input.request_id,
      title: input.title ?? "",
      content: input.content,
      tags: input.tags ?? [],
      color: "default",
      is_pinned: false,
    }, "id,title,tags,created_at"),
  }),
});

const journalEntry = defineTool({
  name: "add_journal_entry",
  title: "Add journal entry",
  description:
    "Write an entry in the owner's own words to the Sparky journal stream, as if captured in Telegram. Sparky classifies it afterwards. Do not write summaries or interpretations here.",
  write: "additive",
  input: z.strictObject({
    request_id: requestId,
    content: z.string().trim().min(1).max(10_000),
  }),
  run: async (input) => ({
    entry: await insertOnce("vanguard_stream", {
      id: input.request_id,
      content: input.content,
      source: "mcp",
      origin: "user",
      metadata: { client: "sparky-mcp" },
    }, "id,timestamp,source"),
  }),
});

export const captureTools = [createTask, updateTask, createNote, journalEntry];
