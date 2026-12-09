/**
 * Supabase Management API token: SUPABASE_ACCESS_TOKEN (CI), else the one `supabase login` stored
 * (macOS keychain entry "Supabase CLI", or ~/.supabase/access-token on other systems).
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

export function supabaseAccessToken() {
  if (process.env.SUPABASE_ACCESS_TOKEN) return process.env.SUPABASE_ACCESS_TOKEN;
  if (process.platform === "darwin") {
    try {
      const raw = execFileSync("security", ["find-generic-password", "-s", "Supabase CLI", "-a", "supabase", "-w"], {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
      }).trim();
      const prefix = "go-keyring-base64:";
      return raw.startsWith(prefix) ? Buffer.from(raw.slice(prefix.length), "base64").toString("utf8") : raw;
    } catch {
      // not logged in through the keychain
    }
  }
  const file = join(homedir(), ".supabase", "access-token");
  if (existsSync(file)) return readFileSync(file, "utf8").trim();
  console.error("No Supabase token: set SUPABASE_ACCESS_TOKEN or run `supabase login`.");
  process.exit(1);
}
