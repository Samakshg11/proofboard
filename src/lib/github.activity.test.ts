import { describe, expect, it } from "vitest";
import { dailyCounts, dateForIndex, gridStart, HEATMAP_DAYS, isFutureDay, toGrid } from "./activity";

const TODAY = new Date("2026-12-03T12:00:00Z");

describe("activity grid", () => {
  it("covers a full 53-week GitHub year starting on a Sunday", () => {
    expect(HEATMAP_DAYS).toBe(371);
    expect(gridStart(TODAY).getUTCDay()).toBe(0);
    expect(new Date(dateForIndex(0, TODAY)).getUTCDay()).toBe(0);
    expect(new Date(dateForIndex(HEATMAP_DAYS - 1, TODAY)).getUTCDay()).toBe(6);
  });

  it("aligns exact counts to the right grid cells", () => {
    const counts = new Map([[dateForIndex(HEATMAP_DAYS - 8, TODAY), 7], [dateForIndex(HEATMAP_DAYS - 9, TODAY), 2]]);
    const daily = dailyCounts(counts, TODAY);
    expect(daily).toHaveLength(371);
    expect(daily[HEATMAP_DAYS - 8]).toBe(7);
    expect(daily[HEATMAP_DAYS - 9]).toBe(2);
    expect(daily[HEATMAP_DAYS - 10]).toBe(0);
  });

  it("marks days after today as future", () => {
    expect(isFutureDay(HEATMAP_DAYS - 1, TODAY)).toBe(true);
    expect(isFutureDay(HEATMAP_DAYS - 8, TODAY)).toBe(false);
  });

  it("buckets exact counts into the five display levels", () => {
    expect(toGrid([0, 1, 2, 3, 5, 6, 8, 9, 100])).toEqual([0, 1, 1, 2, 2, 3, 3, 4, 4]);
  });
});
