import { createHash } from "node:crypto";
import { daysBetweenDateStr, shiftDateStr } from "@vanguard/domain";
import { z } from "npm:zod@4.4.3";

export type ToolData = Record<string, unknown>;

/** Input mistakes the caller can fix; their message is returned to the MCP client. */
export class ToolInputError extends Error {
  override name = "ToolInputError";
}

export interface SparkyTool {
  name: string;
  title: string;
  description: string;
  input: z.ZodObject;
  /** Changes Sparky data. Read tools omit it. */
  write?: "additive" | "update";
  run: (input: Record<string, unknown>) => Promise<ToolData>;
}

/** Keeps the handler input typed by its schema while the registry stays uniform. */
export function defineTool<S extends z.ZodObject>(tool: {
  name: string;
  title: string;
  description: string;
  input: S;
  write?: "additive" | "update";
  run: (input: z.infer<S>) => Promise<ToolData>;
}): SparkyTool {
  return tool as unknown as SparkyTool;
}

export const MAX_RANGE_DAYS = 92;

export const rangeShape = {
  from: z.iso.date().optional().describe(
    "First Europe/Warsaw date (YYYY-MM-DD). Defaults to 6 days before `to`.",
  ),
  to: z.iso.date().optional().describe(
    "Last Europe/Warsaw date (YYYY-MM-DD). Defaults to today.",
  ),
};

export const requestId = z.uuid().describe(
  "Client-generated UUID for this write. Reuse it when retrying so Sparky saves the entry once.",
);

export function resolveRange(
  input: { from?: string; to?: string },
  today: string,
): { from: string; to: string } {
  const to = input.to ?? today;
  const from = input.from ?? shiftDateStr(to, -6);
  if (from > to) throw new ToolInputError("`from` must not be after `to`.");
  if (daysBetweenDateStr(from, to) >= MAX_RANGE_DAYS) {
    throw new ToolInputError(
      `A range can cover at most ${MAX_RANGE_DAYS} days.`,
    );
  }
  return { from, to };
}

/** Returns at most `limit` rows from a query that fetched `limit + 1`. */
export function page<T>(rows: T[] | null, limit: number) {
  const list = rows ?? [];
  return { items: list.slice(0, limit), truncated: list.length > limit };
}

/** Stable UUID derived from a request_id, so retried multi-row writes never double. */
export function derivedUuid(seed: string, index: number) {
  const hex = createHash("sha256").update(`${seed}:${index}`).digest("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${
    hex.slice(17, 20)
  }-${hex.slice(20, 32)}`;
}
