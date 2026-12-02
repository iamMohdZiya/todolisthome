import React from "react";
import { formatCountdown, getUrgencyMeta } from "../utils/urgency";

export default function TaskCard({ task, nowMs, onTogglePin, onComplete, onDelete }) {
  const meta = getUrgencyMeta(task, nowMs);
  const progressPercent = Math.round(meta.urgency * 100);

  return (
    <div
      className={`rounded-xl border p-4 transition-all duration-300 ${meta.cardClasses}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            {task.isPinned && (
              <span className="rounded-md bg-indigo-500/20 px-2 py-0.5 text-xs font-medium text-indigo-300 border border-indigo-500/30">
                Pinned
              </span>
            )}
            <span
              className={`rounded-md border px-2 py-0.5 text-xs font-medium ${meta.badgeClasses}`}
            >
              {meta.label}
            </span>
            {task.linkedIssue && (
              <span className="rounded-md bg-purple-500/15 px-2 py-0.5 text-xs text-purple-300 border border-purple-500/30">
                Client Bug
              </span>
            )}
          </div>

          <h3 className="text-base font-semibold text-white">{task.title}</h3>
          {task.description && (
            <p className="text-sm text-slate-300/85">{task.description}</p>
          )}
        </div>

        <div className="text-right shrink-0">
          <div className="font-mono text-xl font-bold text-white">
            {formatCountdown(meta.remainingMs)}
          </div>
          <div className="text-xs text-slate-400">
            Due {new Date(task.deadline).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          </div>
        </div>
      </div>

      {/* Urgency bar */}
      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
        <div
          className={`h-full transition-all duration-500 ${meta.barClasses}`}
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Actions */}
      <div className="mt-3 flex items-center justify-end gap-2 text-xs">
        <button
          onClick={() => onTogglePin(task)}
          className="rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-slate-200 hover:bg-slate-700 cursor-pointer"
        >
          {task.isPinned ? "Unpin" : "Pin Top"}
        </button>
        <button
          onClick={() => onComplete(task._id)}
          className="rounded-lg bg-emerald-600 px-3 py-1.5 font-medium text-white hover:bg-emerald-500 cursor-pointer"
        >
          Done
        </button>
        <button
          onClick={() => onDelete(task._id)}
          className="rounded-lg border border-red-900/60 bg-red-950/40 px-2.5 py-1.5 text-red-300 hover:bg-red-900/50 cursor-pointer"
        >
          Delete
        </button>
      </div>
    </div>
  );
}