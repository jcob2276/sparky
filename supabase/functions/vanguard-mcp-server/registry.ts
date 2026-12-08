import type { McpServer } from "npm:@modelcontextprotocol/server@2.4.0";
import { z } from "npm:zod@4.4.3";
import { type SparkyTool, type ToolData, ToolInputError } from "./tool.ts";

const taskProposalInput = z.strictObject({
  request_id: z.uuid().describe(
    "Stable UUID for this proposal. Reuse it for retries.",
  ),
  title: z.string().trim().min(1).max(200),
  notes: z.string().trim().max(2000).optional(),
  due_date: z.iso.date().optional().describe("Optional date in Europe/Warsaw."),
});

export type TaskProposalInput = z.infer<typeof taskProposalInput>;

export interface CoreReads {
  today: () => string;
  worldState: (date: string) => Promise<ToolData>;
  calendar: (date: string, includeTitles: boolean) => Promise<ToolData>;
  tasks?: {
    open: () => Promise<ToolData>;
    propose: (input: TaskProposalInput) => Promise<ToolData>;
    get: (id: string) => Promise<ToolData>;
  };
  tools?: SparkyTool[];
}

const readOnly = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};
const dateInput = z.iso.date().optional().describe(
  "Calendar date (YYYY-MM-DD) in Europe/Warsaw. Defaults to today.",
);

function result(data: ToolData) {
  return {
    structuredContent: data,
    content: [{ type: "text" as const, text: JSON.stringify(data) }],
  };
}

function failure(text: string) {
  return { isError: true, content: [{ type: "text" as const, text }] };
}

export async function runTool(read: () => Promise<ToolData>) {
  try {
    return result(await read());
  } catch (error) {
    if (error instanceof ToolInputError) return failure(error.message);
    console.error(
      "[sparky-mcp] Tool failed:",
      error instanceof Error ? error.name : "Unknown",
    );
    return failure("Sparky could not complete this tool call. Try again later.");
  }
}

function annotations(tool: SparkyTool) {
  if (!tool.write) return readOnly;
  // Additive writes are keyed by request_id; updates set absolute values.
  return { ...readOnly, readOnlyHint: false };
}

export function registerTools(server: McpServer, reads: CoreReads) {
  server.registerTool("get_world_state", {
    title: "Daily state",
    description:
      "Read Sparky’s daily snapshot of sleep, recovery, activity, nutrition and task execution. Check source, freshness, and missing values before drawing conclusions.",
    inputSchema: z.strictObject({ date: dateInput }),
    annotations: readOnly,
  }, ({ date }) => runTool(() => reads.worldState(date ?? reads.today())));

  server.registerTool("get_calendar_agenda", {
    title: "Calendar agenda",
    description:
      "Read already-synced calendar events overlapping a Warsaw date. Results come from a stored snapshot; an empty list cannot establish live availability. Event titles are included only upon request.",
    inputSchema: z.strictObject({
      date: dateInput,
      include_titles: z.boolean().optional().describe(
        "Include calendar event titles. Defaults to false.",
      ),
    }),
    annotations: readOnly,
  }, ({ date, include_titles }) =>
    runTool(() =>
      reads.calendar(date ?? reads.today(), include_titles ?? false)
    ));

  const tasks = reads.tasks;
  if (tasks) {
    server.registerTool("list_open_tasks", {
      title: "Open tasks",
      description: "Read the owner’s open Sparky tasks, ordered by due date.",
      inputSchema: z.strictObject({}),
      annotations: readOnly,
    }, () => runTool(tasks.open));
    server.registerTool("propose_task", {
      title: "Propose task",
      description:
        "Queue a proposed task for owner approval in Sparky Settings. Task creation occurs only after approval. Prefer create_task when the owner asked for the task directly. Reuse request_id when retrying.",
      inputSchema: taskProposalInput,
      annotations: { ...readOnly, readOnlyHint: false },
    }, (input) => runTool(() => tasks.propose(input)));
    server.registerTool("get_task_proposal", {
      title: "Task proposal status",
      description:
        "Check whether a proposed task is pending, approved, or denied. An approved proposal includes its created Sparky task ID.",
      inputSchema: z.strictObject({ id: z.uuid() }),
      annotations: readOnly,
    }, ({ id }) => runTool(() => tasks.get(id)));
  }

  for (const tool of reads.tools ?? []) {
    server.registerTool(tool.name, {
      title: tool.title,
      description: tool.description,
      inputSchema: tool.input,
      annotations: annotations(tool),
    }, (input: Record<string, unknown>) => runTool(() => tool.run(input)));
  }
}
