import React from "react";
import {
  Bug,
  Calendar,
  Check,
  Clock,
  Pin,
  PinOff,
  Plus,
  RotateCcw,
  Send,
  Trash2,
  UserCheck,
} from "lucide-react";
import { formatCountdown, getUrgencyMeta } from "../utils/urgency";

export default function TaskCard({
  task,
  nowMs,
  isDelegatedView = false,
  onTogglePin,
  onExtendTimer,
  onComplete,
  onReopen,
  onDelete,
}) {
  const isCompleted = task.status === "completed";
  const meta = getUrgencyMeta(task, nowMs);
  const progressPercent = Math.round(meta.urgency * 100);
  const givenByLabel =
    task.assignedBy ||
    (task.createdBy &&
    String(task.createdBy._id || task.createdBy) !==
      String(task.user?._id || task.user)
      ? task.createdBy.name
      : "");

  return (
    <div
      className={`rounded-2xl border p-4 sm:p-5 transition-all duration-300 ${meta.cardClasses}`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            {task.isPinned && !isCompleted && (
              <span className="inline-flex items-center gap-1 rounded-md bg-indigo-500/20 px-2 py-0.5 text-[11px] font-medium text-indigo-300 border border-indigo-500/30">
                <Pin className="h-3 w-3" />
                Pinned
              </span>
            )}
            <span
              className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${meta.badgeClasses}`}
            >
              {meta.label}
            </span>
            {task.linkedIssue && (
              <span className="inline-flex items-center gap-1 rounded-md bg-violet-500/15 px-2 py-0.5 text-[11px] text-violet-300 border border-violet-500/30">
                <Bug className="h-3 w-3" />
                {task.linkedIssue.clientOrModule || "Client Bug"}
              </span>
            )}
            {isDelegatedView ? (
              <span className="inline-flex items-center gap-1 rounded-md bg-indigo-500/20 px-2 py-0.5 text-[11px] font-medium text-indigo-200 border border-indigo-500/35">
                <Send className="h-3 w-3 text-indigo-300" />
                Assigned to {task.user?.name || "Teammate"}
              </span>
            ) : (
              givenByLabel && (
                <span className="inline-flex items-center gap-1 rounded-md bg-slate-800/90 px-2 py-0.5 text-[11px] text-slate-300 border border-slate-700/80">
                  <UserCheck className="h-3 w-3 text-indigo-300" />
                  Given by {givenByLabel}
                </span>
              )
            )}
          </div>

          <h3
            className={`text-base font-semibold leading-snug ${
              isCompleted ? "text-slate-400 line-through" : "text-white"
            }`}
          >
            {task.title}
          </h3>
          {task.description && (
            <p className="text-xs sm:text-sm text-slate-300/80 leading-relaxed">
              {task.description}
            </p>
          )}
        </div>

        <div className="text-right shrink-0">
          {isCompleted ? (
            <div className="inline-flex items-center gap-1 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-300">
              <Check className="h-3.5 w-3.5" />
              Done
            </div>
          ) : (
            <>
              <div className="font-mono text-xl font-bold text-white tabular-nums">
                {formatCountdown(meta.remainingMs)}
              </div>
              <div className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-slate-400">
                <Clock className="h-3 w-3" />
                Due{" "}
                {new Date(task.deadline).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Urgency bar */}
      <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90">
        <div
          className={`h-full transition-all duration-500 ${meta.barClasses}`}
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Actions */}
      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3 w-3 text-slate-500" />
            {new Date(task.taskDate || task.createdAt).toLocaleDateString()}
          </span>
          <span className="text-slate-500">Allocated: {task.durationMinutes}m</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isCompleted ? (
            <>
              <button
                type="button"
                onClick={() => onTogglePin(task)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-700/80 bg-slate-800/75 px-2.5 py-1.5 text-slate-200 hover:bg-slate-700/80 cursor-pointer"
              >
                {task.isPinned ? (
                  <>
                    <PinOff className="h-3.5 w-3.5" />
                    Unpin
                  </>
                ) : (
                  <>
                    <Pin className="h-3.5 w-3.5" />
                    Pin
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onExtendTimer(task._id, 15)}
                title="Add 15 minutes to deadline"
                className="inline-flex items-center gap-1 rounded-xl border border-indigo-500/35 bg-indigo-500/10 px-2.5 py-1.5 font-medium text-indigo-200 hover:bg-indigo-500/20 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                15m
              </button>

              <button
                type="button"
                onClick={() => onComplete(task._id)}
                className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-500 cursor-pointer"
              >
                <Check className="h-3.5 w-3.5" />
                Done
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => onReopen(task._id)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-slate-200 hover:bg-slate-700 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reopen
            </button>
          )}

          <button
            type="button"
            onClick={() => onDelete(task._id)}
            aria-label="Delete task"
            className="inline-flex items-center gap-1 rounded-xl border border-rose-900/60 bg-rose-950/40 px-2.5 py-1.5 text-rose-300 hover:bg-rose-900/50 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
