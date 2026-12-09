#!/usr/bin/env node
/**
 * Fails if any local migration file has no matching applied version on the
 * remote project, or vice versa (a migration applied directly against remote
 * that was never committed as a file).
 *
 * This has been the root cause of several production incidents in this repo
 * (sprint_reviews, checkpoints_to_todo_items migrations sat unapplied for days
 * because nobody checked the ledger).
 *
 * Reads the ledger through the Management API (GET .../database/migrations), so the
 * token needs only read access: `supabase migration list` demands database_write.
 *
 * Requires: SUPABASE_ACCESS_TOKEN (CI secret). Optional: SUPABASE_PROJECT_REF.
 */
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const PROJECT_REF = process.env.SUPABASE_PROJECT_REF || "pdvqkgfsqziqlhptatgf";
const TOKEN = process.env.SUPABASE_ACCESS_TOKEN;
if (!TOKEN) {
  console.error("Missing SUPABASE_ACCESS_TOKEN.");
  process.exit(1);
}

const MIGRATIONS_DIR = join(fileURLToPath(import.meta.url), "..", "..", "..", "supabase", "migrations");
const local = new Set(
  readdirSync(MIGRATIONS_DIR)
    .map((f) => f.match(/^(\d{14})_.*\.sql$/)?.[1])
    .filter(Boolean),
);

const res = await fetch(`https://api.supabase.com/v1/projects/${PROJECT_REF}/database/migrations`, {
  headers: { Authorization: `Bearer ${TOKEN}` },
});
if (!res.ok) {
  console.error(`Failed to read the remote migration ledger: HTTP ${res.status} ${await res.text()}`);
  process.exit(1);
}
const remote = new Set((await res.json()).map((m) => m.version));

const localOnly = [...local].filter((v) => !remote.has(v)).sort();
const remoteOnly = [...remote].filter((v) => !local.has(v)).sort();

if (localOnly.length === 0 && remoteOnly.length === 0) {
  console.log(`Migration ledger in sync: ${local.size} versions match local <-> remote.`);
  process.exit(0);
}

console.error(`Migration drift detected — ${localOnly.length + remoteOnly.length} version(s) exist on only one side:\n`);
for (const v of localOnly) console.error(`  LOCAL ONLY (not applied to remote):  ${v}`);
for (const v of remoteOnly) console.error(`  REMOTE ONLY (no local file):         ${v}`);
console.error(
  "\nApply pending local migrations to remote, or run `supabase migration repair` " +
  "to fix ledger bookkeeping for versions that were applied through a different tool.",
);
process.exit(1);
