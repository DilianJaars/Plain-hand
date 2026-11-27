/** When the rating pop-up may appear. Pure functions, so they can be tested. */

export interface PromptState {
  /** seconds the site has been open and visible since the pop-up last closed */
  seen: number;
  /** earliest time (ms) the pop-up may show again */
  after: number;
  never: boolean;
}

export type Outcome = "later" | "sent" | "never";

/** Time on the site before the pop-up is offered. */
export const SEEN_SECONDS = 150;
const DAY = 86_400_000;

export const FRESH: PromptState = { seen: 0, after: 0, never: false };

export function isDue(s: PromptState, now: number): boolean {
  return !s.never && s.seen >= SEEN_SECONDS && now >= s.after;
}

export function afterOutcome(outcome: Outcome, now: number): PromptState {
  return { seen: 0, after: now + (outcome === "sent" ? 60 : 3) * DAY, never: outcome === "never" };
}
