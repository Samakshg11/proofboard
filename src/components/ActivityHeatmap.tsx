import type { CSSProperties } from "react";
import { dateForIndex, isFutureDay } from "@/lib/activity";
import { cn } from "@/lib/utils";

const levels = ["bg-[color:var(--color-panel-2)]", "bg-accent/25", "bg-accent/45", "bg-accent/70", "bg-accent"];
const words = ["No activity", "1–2 contributions", "3–5 contributions", "6–8 contributions", "9+ contributions"];

export function ActivityHeatmap({
  days,
  counts,
  total: totalProp,
  label = "Public GitHub activity, last 12 months",
}: {
  days: number[];
  counts?: number[];
  total?: number;
  label?: string;
}) {
  // Exact counts are optional: older snapshots only have the bucketed levels.
  const exactCounts = counts && counts.length === days.length ? counts : undefined;
  const total = totalProp ?? exactCounts?.reduce((sum, count) => sum + count, 0);
  const weeks = Math.ceil(days.length / 7);

  if (!days.length || days.every((day) => day === 0)) {
    return (
      <div className="mono rounded-xl border border-dashed border-white/[0.15] p-4 text-[13px] text-faint">
        No public activity in the last 12 months.
      </div>
    );
  }

  const monthLabels = Array.from({ length: weeks }, (_, week) => {
    const date = dateForIndex(week * 7);
    const month = new Date(date).toLocaleString("en", { month: "short", timeZone: "UTC" });
    if (week === 0) return month;
    const previous = new Date(dateForIndex((week - 1) * 7)).toLocaleString("en", { month: "short", timeZone: "UTC" });
    return month === previous ? "" : month;
  });

  return (
    <div className="overflow-x-auto">
      <div className="flex gap-1">
        <span className="w-6 shrink-0" />
        {monthLabels.map((month, index) => (
          <span key={index} className="mono w-3 shrink-0 text-[8px] text-faint">{month}</span>
        ))}
      </div>
      <div className="mt-1 flex gap-1">
        <div className="grid shrink-0 grid-rows-7 gap-1 text-[8px] leading-3 text-faint">
          <span className="h-3" />
          <span className="h-3">Mon</span>
          <span className="h-3" />
          <span className="h-3">Wed</span>
          <span className="h-3" />
          <span className="h-3">Fri</span>
          <span className="h-3" />
        </div>
        <div className="grid grid-flow-col grid-rows-7 gap-1" role="img" aria-label={label}>
          {days.map((level, index) => {
            const future = isFutureDay(index);
            const date = dateForIndex(index);
            const bucket = future ? 0 : Math.min(4, Math.max(0, level));
            const exact = exactCounts?.[index];
            const detail = future
              ? "No activity yet"
              : typeof exact === "number"
                ? `${exact} contribution${exact === 1 ? "" : "s"}`
                : words[bucket];
            return (
              <span
                key={index}
                title={`${date}: ${detail}`}
                aria-label={`${date}: ${detail}`}
                style={{ "--i": Math.min(index, 80) } as CSSProperties}
                className={cn(
                  "h-3 w-3 rounded-[3px] transition-[box-shadow,transform] duration-150",
                  future ? "bg-transparent" : [levels[bucket], "heat-cell"],
                )}
              />
            );
          })}
        </div>
      </div>
      <div className="mono mt-3 flex items-center gap-2 text-[12px] text-faint">
        <span>Less</span>
        {levels.map((level, index) => (
          <span key={index} className={cn("h-2.5 w-2.5 rounded-[2px]", level)} title={words[index]} />
        ))}
        <span>More</span>
        {typeof total === "number" && <span className="ml-auto text-muted">{total} contributions</span>}
      </div>
    </div>
  );
}
