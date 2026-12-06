import React, { useEffect, useState } from "react";
import {
  Activity,
  Bug,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  MessageSquare,
  Pencil,
  Pin,
  PinOff,
  Play,
  Plus,
  RotateCcw,
  Send,
  Trash2,
  UserCheck,
} from "lucide-react";
import { formatCountdown, getUrgencyMeta } from "../utils/urgency";

const PROGRESS_PRESETS = [0, 25, 50, 75, 100];

function formatRelativeTime(dateInput, nowMs) {
  if (!dateInput) return "";
  const diffSec = Math.max(
    0,
    Math.floor((nowMs - new Date(dateInput).getTime()) / 1000)
  );
  if (diffSec < 60) return "just now";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

function getWorkStageMeta(task) {
  if (task.status === "completed") {
    return {
      label: "Completed",
      pillCls: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
      dotCls: "bg-emerald-400",
      barCls: "bg-emerald-500",
    };
  }
  if (task.status === "in_progress") {
    return {
      label: "In Progress",
      pillCls: "border-indigo-500/35 bg-indigo-500/15 text-indigo-300",
      dotCls: "bg-indigo-400 animate-pulse",
      barCls: "bg-indigo-500",
    };
  }
  return {
    label: "Not Started",
    pillCls: "border-white/[0.08] bg-white/[0.04] text-zinc-400",
    dotCls: "bg-zinc-500",
    barCls: "bg-zinc-600",
  };
}

export default function TaskCard({
  task,
  nowMs,
  currentUserId,
  isDelegatedView = false,
  onEdit,
  onTogglePin,
  onExtendTimer,
  onUpdateProgress,
  onComplete,
  onReopen,
  onDelete,
}) {
  const isCompleted = task.status === "completed";
  const isInProgress = task.status === "in_progress";
  const meta = getUrgencyMeta(task, nowMs);
  const progressPercent = Math.round(meta.urgency * 100);
  const workProgress = isCompleted
    ? 100
    : Math.max(0, Math.min(100, Number(task.progress) || 0));
  const stageMeta = getWorkStageMeta(task);

  const isAssignee =
    !isDelegatedView &&
    (!currentUserId ||
      String(task.user?._id || task.user) === String(currentUserId));

  const [isEditingProgress, setIsEditingProgress] = useState(false);
  const [draftProgress, setDraftProgress] = useState(workProgress);
  const [draftNote, setDraftNote] = useState(task.progressNote || "");
  const [savingProgress, setSavingProgress] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!confirmDelete) return;
    const t = setTimeout(() => setConfirmDelete(false), 3500);
    return () => clearTimeout(t);
  }, [confirmDelete]);

  const givenByLabel =
    task.assignedBy ||
    (task.createdBy &&
    String(task.createdBy._id || task.createdBy) !==
      String(task.user?._id || task.user)
      ? task.createdBy.name
      : "");

  const updatesList = Array.isArray(task.progressUpdates)
    ? [...task.progressUpdates].reverse()
    : [];

  const openProgressEditor = () => {
    setDraftProgress(workProgress);
    setDraftNote(task.progressNote || "");
    setIsEditingProgress((prev) => !prev);
  };

  const handleSaveProgress = async (e) => {
    e.preventDefault();
    if (!onUpdateProgress || savingProgress) return;
    setSavingProgress(true);
    try {
      const clamped = Math.max(
        0,
        Math.min(100, Math.round(Number(draftProgress) || 0))
      );
      const nextStatus =
        clamped === 100
          ? "completed"
          : clamped > 0 || task.status === "in_progress"
            ? "in_progress"
            : "pending";
      await onUpdateProgress(task._id, {
        progress: clamped,
        progressNote: draftNote.trim(),
        status: nextStatus,
      });
      setIsEditingProgress(false);
    } finally {
      setSavingProgress(false);
    }
  };

  const handleQuickStart = async () => {
    if (!onUpdateProgress || savingProgress) return;
    setSavingProgress(true);
    try {
      await onUpdateProgress(task._id, {
        status: "in_progress",
        progress: workProgress,
      });
    } finally {
      setSavingProgress(false);
    }
  };

  const showWorkProgressPanel =
    isDelegatedView ||
    isInProgress ||
    workProgress > 0 ||
    Boolean(task.progressNote);

  return (
    <article
      className={`rounded-xl border p-4 transition-colors duration-200 ${meta.cardClasses}`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            {task.isPinned && !isCompleted && (
              <span className="inline-flex items-center gap-1 rounded-md bg-indigo-500/15 px-2 py-0.5 text-[11px] font-medium text-indigo-300 border border-indigo-500/25">
                <Pin className="h-2.5 w-2.5" />
                Pinned
              </span>
            )}
            <span
              className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium ${meta.badgeClasses}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClasses}`} />
              {meta.label}
            </span>
            {(isDelegatedView || isInProgress) && !isCompleted && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium ${stageMeta.pillCls}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${stageMeta.dotCls}`} />
                {stageMeta.label}
              </span>
            )}
            {task.linkedIssue && (
              <span className="inline-flex items-center gap-1 rounded-md bg-violet-500/10 px-2 py-0.5 text-[11px] font-medium text-violet-300 border border-violet-500/25">
                <Bug className="h-3 w-3" />
                {task.linkedIssue.clientOrModule || "Client Issue"}
              </span>
            )}
            {isDelegatedView ? (
              <span className="inline-flex items-center gap-1 rounded-md bg-white/[0.04] px-2 py-0.5 text-[11px] font-medium text-zinc-200 border border-white/[0.08]">
                <Send className="h-2.5 w-2.5 text-indigo-400" />
                {task.user?.name || "Teammate"}
              </span>
            ) : (
              givenByLabel && (
                <span className="inline-flex items-center gap-1 rounded-md bg-white/[0.04] px-2 py-0.5 text-[11px] text-zinc-300 border border-white/[0.08]">
                  <UserCheck className="h-3 w-3 text-zinc-400" />
                  From {givenByLabel}
                </span>
              )
            )}
          </div>

          <h3
            className={`text-sm sm:text-[15px] font-semibold leading-snug ${
              isCompleted ? "text-zinc-500 line-through" : "text-zinc-100"
            }`}
          >
            {task.title}
          </h3>
          {task.description && (
            <p className="text-xs text-zinc-400 leading-relaxed">
              {task.description}
            </p>
          )}
        </div>

        <div className="text-right shrink-0">
          {isCompleted ? (
            <div className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-300">
              <Check className="h-3 w-3" />
              Done
            </div>
          ) : (
            <>
              <div className="font-mono text-lg font-semibold text-white tabular-nums tracking-tight">
                {formatCountdown(meta.remainingMs)}
              </div>
              <div className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-zinc-500">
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

      {/* Timer elapsed bar */}
      <div className="mt-3 space-y-1">
        {isDelegatedView && !isCompleted && (
          <div className="flex items-center justify-between text-[10px] text-zinc-500">
            <span>Time elapsed</span>
            <span className="font-mono">{progressPercent}%</span>
          </div>
        )}
        <div className="h-1 w-full overflow-hidden rounded-full bg-white/[0.06]">
          <div
            className={`h-full transition-all duration-500 ${meta.barClasses}`}
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Assignee / Work Progress Panel */}
      {showWorkProgressPanel && (
        <div className="mt-3 rounded-lg border border-white/[0.07] bg-[#0c0c10] p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-zinc-300">
              <Activity className="h-3.5 w-3.5 text-indigo-400" />
              {isDelegatedView
                ? `${task.user?.name || "Assignee"} progress`
                : "Work progress"}
            </span>
            <div className="flex items-center gap-2">
              {task.progressUpdatedAt ? (
                <span className="text-[11px] text-zinc-500">
                  Updated {formatRelativeTime(task.progressUpdatedAt, nowMs)}
                </span>
              ) : (
                isDelegatedView && (
                  <span className="text-[11px] text-zinc-600">
                    No updates yet
                  </span>
                )
              )}
              <span className="font-mono text-xs font-semibold text-zinc-100">
                {workProgress}%
              </span>
            </div>
          </div>

          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
            <div
              className={`h-full transition-all duration-500 ${stageMeta.barCls}`}
              style={{ width: `${workProgress}%` }}
            />
          </div>

          {task.progressNote && (
            <div className="flex items-start gap-2 rounded-md bg-white/[0.03] px-2.5 py-1.5 text-xs text-zinc-300">
              <MessageSquare className="h-3.5 w-3.5 text-zinc-400 shrink-0 mt-0.5" />
              <span className="break-words">{task.progressNote}</span>
            </div>
          )}

          {isDelegatedView && updatesList.length > 0 && (
            <div>
              <button
                type="button"
                onClick={() => setShowHistory((prev) => !prev)}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-400 hover:text-zinc-200 cursor-pointer"
              >
                {showHistory ? (
                  <ChevronUp className="h-3 w-3" />
                ) : (
                  <ChevronDown className="h-3 w-3" />
                )}
                Activity log ({updatesList.length})
              </button>

              {showHistory && (
                <div className="mt-2 space-y-1.5 border-l border-white/[0.08] pl-3 max-h-36 overflow-y-auto">
                  {updatesList.map((entry, idx) => (
                    <div
                      key={entry._id || `${entry.createdAt}-${idx}`}
                      className="text-[11px] text-zinc-400 flex items-start justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <span className="font-mono font-semibold text-zinc-200">
                          {entry.progress}%
                        </span>{" "}
                        <span className="text-zinc-500">
                          ({entry.status.replace("_", " ")})
                        </span>
                        {entry.note && (
                          <span className="text-zinc-300"> — {entry.note}</span>
                        )}
                      </div>
                      <span className="shrink-0 text-[10px] text-zinc-600">
                        {formatRelativeTime(entry.createdAt, nowMs)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Inline Progress Editor (for assignee) */}
      {isAssignee && isEditingProgress && !isCompleted && (
        <form
          onSubmit={handleSaveProgress}
          className="mt-3 rounded-lg border border-indigo-500/30 bg-[#0c0c10] p-3 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2 text-xs">
            <label className="font-medium text-zinc-200">
              Update Progress
            </label>
            <span className="font-mono font-semibold text-indigo-300">
              {draftProgress}%
            </span>
          </div>

          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={draftProgress}
            onChange={(e) => setDraftProgress(Number(e.target.value))}
            className="w-full accent-indigo-500 cursor-pointer"
          />

          <div className="flex flex-wrap gap-1.5">
            {PROGRESS_PRESETS.map((pct) => (
              <button
                key={pct}
                type="button"
                onClick={() => setDraftProgress(pct)}
                className={`rounded-md border px-2 py-0.5 text-[11px] font-mono cursor-pointer ${
                  Number(draftProgress) === pct
                    ? "border-indigo-500/50 bg-indigo-500/20 text-indigo-200"
                    : "border-white/[0.08] bg-white/[0.03] text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {pct}%
              </button>
            ))}
          </div>

          <input
            type="text"
            maxLength={300}
            value={draftNote}
            onChange={(e) => setDraftNote(e.target.value)}
            placeholder="Status note (e.g. Working on API, waiting for review)..."
            className="w-full rounded-lg border border-white/[0.09] bg-[#141419] px-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
          />

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsEditingProgress(false)}
              className="rounded-lg border border-white/[0.1] px-2.5 py-1 text-[11px] text-zinc-300 hover:bg-white/[0.05] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingProgress}
              className="rounded-lg bg-indigo-600 px-3 py-1 text-[11px] font-medium text-white hover:bg-indigo-500 disabled:opacity-60 cursor-pointer"
            >
              {savingProgress
                ? "Saving..."
                : Number(draftProgress) === 100
                  ? "Save & Complete"
                  : "Save Update"}
            </button>
          </div>
        </form>
      )}

      {/* Footer Metadata & Actions */}
      <div className="mt-3 pt-2.5 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2.5 text-[11px] text-zinc-500">
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3 w-3" />
            {new Date(task.taskDate || task.createdAt).toLocaleDateString()}
          </span>
          <span>&bull;</span>
          <span className="font-mono">{task.durationMinutes}m</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {!isCompleted ? (
            <>
              {isAssignee && task.status === "pending" && (
                <button
                  type="button"
                  disabled={savingProgress}
                  onClick={handleQuickStart}
                  className="inline-flex items-center gap-1 rounded-lg border border-indigo-500/35 bg-indigo-500/15 px-2.5 py-1 text-[11px] font-medium text-indigo-200 hover:bg-indigo-500/25 disabled:opacity-60 cursor-pointer"
                >
                  <Play className="h-3 w-3" />
                  Start
                </button>
              )}

              {isAssignee && (
                <button
                  type="button"
                  onClick={openProgressEditor}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/[0.09] bg-white/[0.03] px-2.5 py-1 text-[11px] font-medium text-zinc-200 hover:bg-white/[0.07] cursor-pointer"
                >
                  <Activity className="h-3 w-3 text-indigo-400" />
                  Progress
                </button>
              )}

              {onEdit && (
                <button
                  type="button"
                  onClick={() => onEdit(task)}
                  title="Edit task"
                  className="inline-flex items-center gap-1 rounded-lg border border-white/[0.09] bg-white/[0.03] px-2 py-1 text-[11px] text-zinc-300 hover:bg-white/[0.07] hover:text-white cursor-pointer"
                >
                  <Pencil className="h-3 w-3" />
                  <span className="hidden sm:inline">Edit</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onTogglePin(task)}
                title={task.isPinned ? "Unpin task" : "Pin task"}
                className="inline-flex items-center gap-1 rounded-lg border border-white/[0.09] bg-white/[0.03] px-2 py-1 text-[11px] text-zinc-300 hover:bg-white/[0.07] hover:text-white cursor-pointer"
              >
                {task.isPinned ? (
                  <PinOff className="h-3 w-3 text-indigo-400" />
                ) : (
                  <Pin className="h-3 w-3" />
                )}
              </button>

              <button
                type="button"
                onClick={() => onExtendTimer(task._id, 15)}
                title="Extend timer by 15 minutes"
                className="inline-flex items-center gap-0.5 rounded-lg border border-white/[0.09] bg-white/[0.03] px-2 py-1 font-mono text-[11px] text-zinc-300 hover:bg-white/[0.07] hover:text-white cursor-pointer"
              >
                <Plus className="h-3 w-3" />
                15m
              </button>

              <button
                type="button"
                onClick={() => onComplete(task._id)}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600/90 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-emerald-500 cursor-pointer"
              >
                <Check className="h-3 w-3" />
                Done
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => onReopen(task._id)}
              className="inline-flex items-center gap-1 rounded-lg border border-white/[0.09] bg-white/[0.03] px-2.5 py-1 text-[11px] font-medium text-zinc-300 hover:bg-white/[0.07] cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              Reopen
            </button>
          )}

          {confirmDelete ? (
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setConfirmDelete(false);
                  onDelete(task._id);
                }}
                className="rounded-lg bg-rose-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-rose-500 cursor-pointer"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="rounded-lg border border-white/[0.1] px-2 py-1 text-[11px] text-zinc-400 hover:text-zinc-200 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              aria-label="Delete task"
              title="Delete task"
              className="inline-flex items-center rounded-lg border border-white/[0.07] bg-white/[0.02] p-1 text-zinc-500 hover:border-rose-500/30 hover:bg-rose-500/10 hover:text-rose-400 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
