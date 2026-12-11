// Kill switch (CLAUDE.md §11). The assistant is off if ASSISTANT_ENABLED is not a "yes" value, or if
// data/flags.json says {"assistantEnabled": false}. Read fresh on every request.
// Fails closed: a flags.json that exists but cannot be read or has a non-boolean flag turns the assistant off.
// A missing flags.json means "no override" (on, unless the env var says otherwise).

import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const DEFAULT_FLAGS_PATH = join(process.cwd(), "data", "flags.json");

const ENV_ON = new Set(["true", "1", "yes", "on"]);

export function isAssistantEnabled(
  opts: { env?: Record<string, string | undefined>; flagsPath?: string } = {},
): boolean {
  const env = opts.env ?? process.env;
  const raw = env.ASSISTANT_ENABLED;
  if (raw !== undefined && !ENV_ON.has(raw.trim().toLowerCase())) return false;

  const path = opts.flagsPath ?? DEFAULT_FLAGS_PATH;
  // turbopackIgnore: a runtime path (tests pass a temp file); stops Next tracing the whole project.
  if (!existsSync(/* turbopackIgnore: true */ path)) return true;
  try {
    const flags: unknown = JSON.parse(readFileSync(/* turbopackIgnore: true */ path, "utf8"));
    if (!flags || typeof flags !== "object" || Array.isArray(flags)) return false;
    if (!("assistantEnabled" in flags)) return true;
    const value = (flags as { assistantEnabled: unknown }).assistantEnabled;
    return value === true;
  } catch {
    return false;
  }
}

/**
 * Used by the /admin kill-switch toggle (Session 6). Writes a temp file and renames it over flags.json, so a
 * reader never sees a half-written file (which would fail closed and switch the assistant off).
 */
export function setAssistantEnabled(enabled: boolean, flagsPath: string = DEFAULT_FLAGS_PATH): void {
  const tmp = `${flagsPath}.${process.pid}.tmp`;
  writeFileSync(tmp, JSON.stringify({ assistantEnabled: enabled }, null, 2) + "\n", "utf8");
  renameSync(tmp, flagsPath);
}

/** Whether the env var alone switches the assistant off (then the /admin toggle cannot switch it on). */
export function envDisablesAssistant(env: Record<string, string | undefined> = process.env): boolean {
  const raw = env.ASSISTANT_ENABLED;
  return raw !== undefined && !ENV_ON.has(raw.trim().toLowerCase());
}
