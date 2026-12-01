import { cn } from "@/lib/utils";

const levels = ["bg-panel-2", "bg-accent/20", "bg-accent/40", "bg-accent/70", "bg-accent"];

export function ActivityHeatmap({ days, label = "GitHub activity, last 34 weeks" }: { days: number[]; label?: string }) {
  if (!days.length || days.every((day) => day === 0)) {
    return (
      <div className="mono rounded-xl border border-dashed border-line p-4 text-xs text-muted">
        No activity data available for this period. Add GITHUB_TOKEN to load the full contribution calendar.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <div className="grid grid-flow-col grid-rows-7 gap-1" role="img" aria-label={label}>
        {days.map((level, i) => (
          <span key={i} className={cn("h-3 w-3 rounded-[3px]", levels[Math.min(4, Math.max(0, level))])} />
        ))}
      </div>
      <div className="mono mt-3 flex items-center gap-2 text-[10px] text-muted">
        <span>Less</span>
        {levels.map((level, i) => <span key={i} className={cn("h-2.5 w-2.5 rounded-[2px]", level)} />)}
        <span>More</span>
      </div>
    </div>
  );
}
