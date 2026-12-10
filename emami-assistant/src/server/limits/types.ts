// Token caps per user (agreed with Ayush, 2026-12-08). What a cap counts: tokens in + out of the user's typed
// questions (chips use no model tokens and are never capped). Daily = from India midnight; weekly = from
// Monday 00:00 India time. Soft cap: a question that starts under the cap always finishes.
//
// Code reads the two interfaces below. Now: data/limits.json + the JSONL logs. Stage B: Postgres tables for
// the limits and the request log, with the same interfaces, so the orchestrator and /admin do not change.

/** A token cap, or null for "no limit". */
export type Cap = number | null;
export type CapPair = { daily: Cap; weekly: Cap };
export type Period = keyof CapPair;

/** `users[id]` overrides the default per period; a period left out means "use the default". */
export type Limits = { default: CapPair; users: Record<string, Partial<CapPair>> };

/** ok: false when the stored limits cannot be read or are invalid: typed questions are refused (fail closed). */
export type LimitsState = { ok: true; limits: Limits } | { ok: false; error: string };

export interface LimitsStore {
  read(): Promise<LimitsState>;
  write(next: Limits): Promise<void>;
}

/** Tokens used (in + out, typed questions) today and this week, India time. */
export type Usage = { day: number; week: number };

export interface UsageStore {
  usage(userId: string, now: Date): Promise<Usage>;
  /** Average tokens (in + out) per typed question that reached the model, over the 7 days up to `now`. */
  averageTokensPerQuestion(now: Date): Promise<number | null>;
}

export const NO_LIMITS: Limits = { default: { daily: null, weekly: null }, users: {} };

/** Bounds a cap must fall within (whole numbers). One typed question is about 1,500 tokens on this laptop. */
export const CAP_BOUNDS: Record<Period, { min: number; max: number }> = {
  daily: { min: 1_000, max: 2_000_000 },
  weekly: { min: 1_000, max: 10_000_000 },
};

export const NEAR_CAP_SHARE = 0.8;
