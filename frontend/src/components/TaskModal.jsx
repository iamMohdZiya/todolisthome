import React, { useEffect, useState } from "react";
import { Calendar, Clock, Pin, UserCheck, Users, X } from "lucide-react";

const PRESETS = [15, 30, 45, 60, 120];

export default function TaskModal({
  isOpen,
  onClose,
  onCreateTask,
  users = [],
  currentUser,
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [assigneeId, setAssigneeId] = useState("");
  const [taskDate, setTaskDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [assignedBy, setAssignedBy] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [isPinned, setIsPinned] = useState(false);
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
      await onCreateTask({
        title: title.trim(),
        description: description.trim(),
        assigneeId: effectiveAssigneeId || undefined,
        taskDate,
        assignedBy: assignedBy.trim(),
        durationMinutes: mins,
        deadline: new Date(Date.now() + mins * 60 * 1000).toISOString(),
        isPinned,
      });
      setTitle("");
      setDescription("");
      setAssigneeId("");
      setTaskDate(new Date().toISOString().slice(0, 10));
      setAssignedBy("");
      setDurationMinutes(30);
      setIsPinned(false);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="pq-glass-elevated w-full max-w-lg rounded-3xl p-6 pq-animate-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-lg font-semibold text-white">Add Timed Task</h2>
            <p className="text-xs text-slate-400">
              Start a countdown timer for yourself or assign to a teammate
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-300">
              Task Title
            </label>
            <input
              type="text"
              autoFocus
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Finalize Q4 client proposal"
              className="w-full rounded-xl border border-slate-700/80 bg-slate-950/90 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
              <Users className="h-3.5 w-3.5 text-indigo-400" />
              Assign To User
            </label>
            <select
              value={effectiveAssigneeId}
              onChange={(e) => handleAssigneeChange(e.target.value)}
              className="w-full rounded-xl border border-slate-700/80 bg-slate-950/90 px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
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
              <p className="text-[11px] text-slate-500">
                Other registered accounts will appear here when created.
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
                <UserCheck className="h-3.5 w-3.5 text-indigo-400" />
                Task Given By
              </label>
              <input
                type="text"
                value={assignedBy}
                onChange={(e) => setAssignedBy(e.target.value)}
                placeholder="e.g. Manager, Client, Self"
                className="w-full rounded-xl border border-slate-700/80 bg-slate-950/90 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
                <Calendar className="h-3.5 w-3.5 text-indigo-400" />
                Task Date
              </label>
              <input
                type="date"
                value={taskDate}
                onChange={(e) => setTaskDate(e.target.value)}
                className="w-full rounded-xl border border-slate-700/80 bg-slate-950/90 px-3.5 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-indigo-400" />
                Timer Duration (minutes)
              </label>
              <input
                type="number"
                min={1}
                max={1440}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                className="w-24 rounded-lg border border-slate-700/80 bg-slate-950/90 px-2.5 py-1 text-right font-mono text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setDurationMinutes(preset)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-medium border transition-all cursor-pointer ${
                    Number(durationMinutes) === preset
                      ? "border-indigo-500 bg-indigo-500/20 text-indigo-200"
                      : "border-slate-800 bg-slate-950/80 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {preset}m
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-300">
              Context / Notes (optional)
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add acceptance criteria, links, or quick reminders..."
              className="w-full rounded-xl border border-slate-700/80 bg-slate-950/90 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <label className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 py-2.5 cursor-pointer">
            <span className="flex items-center gap-2 text-xs font-medium text-slate-200">
              <Pin className="h-3.5 w-3.5 text-indigo-400" />
              Pin task to top of queue
            </span>
            <input
              type="checkbox"
              checked={isPinned}
              onChange={(e) => setIsPinned(e.target.checked)}
              className="h-4 w-4 rounded border-slate-700 bg-slate-900 accent-indigo-500"
            />
          </label>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2 text-xs sm:text-sm font-semibold text-white shadow-md shadow-indigo-950/60 hover:brightness-110 disabled:opacity-60 cursor-pointer"
            >
              {submitting
                ? "Assigning..."
                : String(effectiveAssigneeId) !== String(currentUser?.id)
                  ? "Assign Task"
                  : "Start Task Timer"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
