import React from "react";
import { AlertTriangle, CheckCircle2, Flame, ListTodo } from "lucide-react";

export default function StatsBar({
  activeCount,
  urgentCount,
  openIssuesCount,
  completedCount,
  activeHighlight,
  onSelectStat,
}) {
  const cards = [
    {
      id: "active",
      label: "Active Queue",
      value: activeCount,
      hint: "Timed tasks running",
      icon: ListTodo,
      iconColor: "text-sky-400",
      dotColor: "bg-sky-400",
    },
    {
      id: "urgent",
      label: "Urgent / Overdue",
      value: urgentCount,
      hint: urgentCount > 0 ? "Requires immediate focus" : "All deadlines healthy",
      icon: Flame,
      iconColor: urgentCount > 0 ? "text-rose-400" : "text-zinc-500",
      dotColor: urgentCount > 0 ? "bg-rose-400" : "bg-zinc-600",
    },
    {
      id: "issues",
      label: "Open Issues",
      value: openIssuesCount,
      hint: "Unresolved client reports",
      icon: AlertTriangle,
      iconColor: openIssuesCount > 0 ? "text-amber-400" : "text-zinc-500",
      dotColor: openIssuesCount > 0 ? "bg-amber-400" : "bg-zinc-600",
    },
    {
      id: "completed",
      label: "Completed",
      value: completedCount,
      hint: "Finished tasks",
      icon: CheckCircle2,
      iconColor: "text-emerald-400",
      dotColor: "bg-emerald-400",
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {cards.map((card) => {
        const Icon = card.icon;
        const isActive = activeHighlight === card.id;
        return (
          <button
            key={card.id}
            type="button"
            onClick={() => onSelectStat?.(card.id)}
            className={`text-left rounded-xl border px-4 py-3.5 transition-all cursor-pointer ${
              isActive
                ? "border-indigo-500/45 bg-indigo-500/[0.06]"
                : "border-white/[0.08] bg-[#111115] hover:border-white/[0.15] hover:bg-[#14141a]"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400">
                <span className={`h-1.5 w-1.5 rounded-full ${card.dotColor}`} />
                {card.label}
              </span>
              <Icon className={`h-4 w-4 ${card.iconColor}`} />
            </div>
            <div className="mt-2 flex items-baseline justify-between gap-2">
              <span className="text-2xl font-semibold tracking-tight text-white tabular-nums">
                {card.value}
              </span>
              <span className="text-[11px] text-zinc-500 truncate">
                {card.hint}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
