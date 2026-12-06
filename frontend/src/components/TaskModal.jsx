import React, { useEffect, useState } from "react";
import { Calendar, Clock, Pin, UserCheck, Users, X } from "lucide-react";

const PRESETS = [15, 30, 45, 60, 120];

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

export default function TaskModal({
  isOpen,
  onClose,
  onCreateTask,
  onUpdateTask,
  initialTask = null,
  users = [],
  currentUser,
}) {
  const isEditing = Boolean(initialTask?._id);

  const [title, setTitle] = useState(() => initialTask?.title || "");
  const [description, setDescription] = useState(
    () => initialTask?.description || ""
  );
  const [assigneeId, setAssigneeId] = useState(() =>
    initialTask
      ? String(initialTask.user?._id || initialTask.user || currentUser?.id || "")
      : ""
  );
  const [taskDate, setTaskDate] = useState(() =>
    initialTask?.taskDate
      ? new Date(initialTask.taskDate).toISOString().slice(0, 10)
      : todayIsoDate()
  );
  const [assignedBy, setAssignedBy] = useState(
    () => initialTask?.assignedBy || ""
  );
  const [durationMinutes, setDurationMinutes] = useState(
    () => initialTask?.durationMinutes || 30
  );
  const [isPinned, setIsPinned] = useState(() =>
    Boolean(initialTask?.isPinned)
  );
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const otherUsers = users.filter(
    (u) => String(u.id) !== String(currentUser?.id)
  );
  const effectiveAssigneeId = assigneeId || currentUser?.id || "";

  const handleAssigneeChange = (nextId) => {
    setAssigneeId(nextId);
    const isDelegating =
      nextId && String(nextId) !== String(currentUser?.id);
    if (isDelegating && !assignedBy.trim() && currentUser?.name) {
      setAssignedBy(currentUser.name);
    } else if (!isDelegating && assignedBy === currentUser?.name) {
      setAssignedBy("");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || submitting) return;
    setSubmitting(true);
    try {
      const mins = Math.max(1, Number(durationMinutes) || 30);
      const payload = {
        title: title.trim(),
        description: description.trim(),
        assigneeId: effectiveAssigneeId || undefined,
        taskDate,
        assignedBy: assignedBy.trim(),
        durationMinutes: mins,
        isPinned,
      };

      if (isEditing && onUpdateTask) {
        if (mins !== initialTask.durationMinutes) {
          const baseStart = new Date(initialTask.createdAt || Date.now()).getTime();
          payload.deadline = new Date(
            Math.max(Date.now() + 60000, baseStart + mins * 60 * 1000)
          ).toISOString();
        }
        await onUpdateTask(initialTask._id, payload);
      } else {
        payload.deadline = new Date(Date.now() + mins * 60 * 1000).toISOString();
        await onCreateTask(payload);
      }
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const isDelegating =
    String(effectiveAssigneeId) !== String(currentUser?.id || "");

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="pq-glass-elevated flex w-full max-w-lg max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-2rem)] flex-col overflow-hidden rounded-2xl pq-animate-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-white/[0.08] px-5 pt-4 pb-3">
          <div>
            <h2 className="text-base font-semibold text-white">
              {isEditing ? "Edit Task" : "New Timed Task"}
            </h2>
            <p className="text-xs text-zinc-400">
              {isEditing
                ? "Update task details, assignee, or allocated timer"
                : "Start a countdown timer for yourself or assign to a teammate"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/[0.06] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 space-y-3.5">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-zinc-300">
                Task Title
              </label>
              <input
                type="text"
                autoFocus
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Finalize Q4 client proposal"
                className="w-full rounded-lg border border-white/[0.1] bg-[#0c0c10] px-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-medium text-zinc-300">
                <Users className="h-3.5 w-3.5 text-indigo-400" />
                Assign To
              </label>
              <select
                value={effectiveAssigneeId}
                onChange={(e) => handleAssigneeChange(e.target.value)}
                className="w-full rounded-lg border border-white/[0.1] bg-[#0c0c10] px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
              >
                <option value={currentUser?.id || ""}>
                  Myself ({currentUser?.name || "Current user"})
                </option>
                {otherUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.email})
                  </option>
                ))}
              </select>
              {otherUsers.length === 0 && (
                <p className="text-[11px] text-zinc-500">
                  Other registered workspace members will appear here.
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-xs font-medium text-zinc-300">
                  <UserCheck className="h-3.5 w-3.5 text-zinc-400" />
                  Requested By
                </label>
                <input
                  type="text"
                  value={assignedBy}
                  onChange={(e) => setAssignedBy(e.target.value)}
                  placeholder="e.g. Manager, Client, Self"
                  className="w-full rounded-lg border border-white/[0.1] bg-[#0c0c10] px-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-xs font-medium text-zinc-300">
                  <Calendar className="h-3.5 w-3.5 text-zinc-400" />
                  Task Date
                </label>
                <input
                  type="date"
                  value={taskDate}
                  onChange={(e) => setTaskDate(e.target.value)}
                  className="w-full rounded-lg border border-white/[0.1] bg-[#0c0c10] px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-zinc-300 flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-indigo-400" />
                  Timer Duration (minutes)
                </label>
                <input
                  type="number"
                  min={1}
                  max={1440}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(e.target.value)}
                  className="w-24 rounded-lg border border-white/[0.1] bg-[#0c0c10] px-2.5 py-1 text-right font-mono text-sm text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setDurationMinutes(preset)}
                    className={`rounded-lg px-2.5 py-1 font-mono text-xs font-medium border transition-colors cursor-pointer ${
                      Number(durationMinutes) === preset
                        ? "border-indigo-500/50 bg-indigo-500/20 text-indigo-200"
                        : "border-white/[0.08] bg-[#0c0c10] text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    {preset}m
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-zinc-300">
                Notes / Acceptance Criteria (optional)
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Add acceptance criteria, links, or quick reminders..."
                className="w-full rounded-lg border border-white/[0.1] bg-[#0c0c10] px-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <label className="flex items-center justify-between rounded-lg border border-white/[0.08] bg-[#0c0c10] px-3 py-2 cursor-pointer">
              <span className="flex items-center gap-2 text-xs font-medium text-zinc-200">
                <Pin className="h-3.5 w-3.5 text-indigo-400" />
                Pin task to top of queue
              </span>
              <input
                type="checkbox"
                checked={isPinned}
                onChange={(e) => setIsPinned(e.target.checked)}
                className="h-4 w-4 rounded border-zinc-700 bg-zinc-900 accent-indigo-500"
              />
            </label>
          </div>

          <div className="flex shrink-0 items-center justify-end gap-2 border-t border-white/[0.08] px-5 py-3 bg-[#111115]">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-white/[0.1] px-3.5 py-1.5 text-xs font-medium text-zinc-300 hover:bg-white/[0.05] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-indigo-600 px-4 py-1.5 text-xs sm:text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-60 cursor-pointer"
            >
              {submitting
                ? "Saving..."
                : isEditing
                  ? "Save Changes"
                  : isDelegating
                    ? "Assign Task"
                    : "Start Task Timer"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
