import React from "react";
import { AlertTriangle, CheckCircle2, Flame, ListTodo } from "lucide-react";

export default function StatsBar({ activeCount, urgentCount, openIssuesCount, completedCount }) {
  const cards = [
    {
      label: "Active Queue",
      value: activeCount,
      hint: "Timed tasks in motion",
      icon: ListTodo,
      accent: "text-sky-300 bg-sky-500/15 border-sky-500/25",
    },
    {
      label: "Urgent / Overdue",
      value: urgentCount,
      hint: urgentCount > 0 ? "Needs immediate attention" : "All deadlines healthy",
      icon: Flame,
      accent:
        urgentCount > 0
          ? "text-rose-300 bg-rose-500/20 border-rose-500/35"
          : "text-slate-300 bg-slate-800/70 border-slate-700/60",
    },
    {
      label: "Open Issues",
      value: openIssuesCount,
      hint: "Client bugs awaiting fix",
      icon: AlertTriangle,
      accent: "text-amber-300 bg-amber-500/15 border-amber-500/25",
    },
    {
      label: "Completed",
      value: completedCount,
      hint: "Shipped & checked off",
      icon: CheckCircle2,
      accent: "text-emerald-300 bg-emerald-500/15 border-emerald-500/25",
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="pq-glass rounded-2xl p-4 flex items-center justify-between gap-3"
          >
            <div>
              <p className="text-xs font-medium text-slate-400">{card.label}</p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-white tabular-nums">
                {card.value}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">{card.hint}</p>
            </div>
            <div className={`rounded-xl border p-2.5 shrink-0 ${card.accent}`}>
              <Icon className="h-5 w-5" />
            </div>
          </div>
        );
      })}
    </div>
  );
}
