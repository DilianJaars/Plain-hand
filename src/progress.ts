/** Remembers the flagged percentage of recent checks, so a student can see a draft improving. Only numbers are kept. */

export const MAX_HISTORY = 8;

export function parseHistory(raw: string | null): number[] {
  try {
    const v = JSON.parse(raw ?? "") as unknown;
    if (!Array.isArray(v)) return [];
    return v.filter((n): n is number => typeof n === "number" && n >= 0 && n <= 100).slice(-MAX_HISTORY);
  } catch {
    return [];
  }
}

/** Reading the same draft twice in a row should not add a second bar. */
export function addCheck(history: number[], pct: number): number[] {
  return history[history.length - 1] === pct ? history : [...history, pct].slice(-MAX_HISTORY);
}

export function progressNote(history: number[]): string {
  if (history.length < 2) return "Rework a red passage and press Read it again to see the change.";
  const diff = history[history.length - 1]! - history[0]!;
  if (diff === 0) return "Level with where you started.";
  return Math.abs(diff) + " points " + (diff < 0 ? "less" : "more") + " in red than your first check.";
}

export function progressHtml(history: number[]): string {
  if (!history.length) return "";
  return (
    '<div class="progress"><span class="meter-label">Your progress</span><ol class="bars">' +
    history
      .map((p) => {
        const h = Math.max(2, Math.round(p * 0.4));
        // SVG attributes, because the site's security policy blocks inline styles.
        return '<li><svg width="100%" height="40" aria-hidden="true"><rect x="0" y="' + (40 - h) + '" width="100%" height="' + h + '" rx="3"/></svg><span>' + p + "%</span></li>";
      })
      .join("") +
    '</ol><p class="meter-note">' + progressNote(history) + "</p></div>"
  );
}
