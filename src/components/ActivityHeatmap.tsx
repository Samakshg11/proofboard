import { cn } from "@/lib/utils";

const levels = ["bg-panel-2", "bg-accent/20", "bg-accent/40", "bg-accent/70", "bg-accent"];
const words = ["No activity", "1–2 contributions", "3–5 contributions", "6–8 contributions", "9+ contributions"];

function dateForIndex(i: number, total: number): string {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  return new Date(today.getTime() - (total - 1 - i) * 86_400_000).toISOString().slice(0, 10);
}

export function ActivityHeatmap({ days, label = "GitHub activity, last 34 weeks" }: { days: number[]; label?: string }) {
  if (!days.length || days.every((day) => day === 0)) {
    return (
      <div className="mono rounded-xl border border-dashed border-line p-4 text-xs text-muted">
        No public activity in the last 34 weeks.
      </div>
    );
  }

  const monthLabels = days.map((_, i) => {
    if (i % 7 !== 0) return "";
    const date = dateForIndex(i, days.length);
    const month = new Date(date).toLocaleString("en", { month: "short", timeZone: "UTC" });
    const previous = dateForIndex(Math.max(0, i - 7), days.length);
    const previousMonth = new Date(previous).toLocaleString("en", { month: "short", timeZone: "UTC" });
    return month === previousMonth ? "" : month;
  });

  return (
    <div className="overflow-x-auto">
      <div className="flex gap-1">
        {monthLabels.map((month, i) => (
          <span key={i} className="mono w-3 shrink-0 text-[8px] text-muted">{month}</span>
        ))}
      </div>
      <div className="mt-1 grid grid-flow-col grid-rows-7 gap-1" role="img" aria-label={label}>
        {days.map((level, i) => {
          const bucket = Math.min(4, Math.max(0, level));
          const date = dateForIndex(i, days.length);
          return (
            <span
              key={i}
              title={`${date}: ${words[bucket]}`}
              aria-label={`${date}: ${words[bucket]}`}
              className={cn("h-3 w-3 rounded-[3px]", levels[bucket])}
            />
          );
        })}
      </div>
      <div className="mono mt-3 flex items-center gap-2 text-[10px] text-muted">
        <span>Less</span>
        {levels.map((level, i) => <span key={i} className={cn("h-2.5 w-2.5 rounded-[2px]", level)} title={words[i]} />)}
        <span>More</span>
      </div>
    </div>
  );
}
