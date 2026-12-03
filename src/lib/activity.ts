// GitHub's contribution graph is 53 weeks of 7 days, starting on a Sunday.
export const HEATMAP_WEEKS = 53;
export const HEATMAP_DAYS = HEATMAP_WEEKS * 7;

function todayUtc(today = new Date()): Date {
  const date = new Date(today);
  date.setUTCHours(0, 0, 0, 0);
  return date;
}

// GitHub's graph ends on the Saturday of the current week (future days are
// empty), so anchor there and walk back 53 weeks to the Sunday that starts it.
export function gridStart(today = new Date()): Date {
  const date = todayUtc(today);
  const toSaturday = 6 - date.getUTCDay();
  date.setUTCDate(date.getUTCDate() + toSaturday - (HEATMAP_DAYS - 1));
  return date;
}

export function dateForIndex(index: number, today = new Date()): string {
  return new Date(gridStart(today).getTime() + index * 86_400_000).toISOString().slice(0, 10);
}

export function isFutureDay(index: number, today = new Date()): boolean {
  return dateForIndex(index, today) > todayUtc(today).toISOString().slice(0, 10);
}

// Exact contribution count for each grid cell, oldest first. Days outside the
// API's returned calendar (including future days) simply have no count.
export function dailyCounts(counts: Map<string, number>, today = new Date()): number[] {
  const start = gridStart(today).getTime();
  return Array.from({ length: HEATMAP_DAYS }, (_, index) =>
    counts.get(new Date(start + index * 86_400_000).toISOString().slice(0, 10)) ?? 0
  );
}

export function toGrid(counts: number[]): number[] {
  return counts.map((count) =>
    count === 0 ? 0 : count > 8 ? 4 : count > 5 ? 3 : count > 2 ? 2 : 1
  );
}
