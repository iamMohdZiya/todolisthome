import React, { useEffect, useState } from "react";
import { Bug, Calendar, User, X } from "lucide-react";

const SEVERITIES = [
  { value: "low", label: "Low", cls: "border-white/20 bg-white/[0.08] text-zinc-200" },
  { value: "medium", label: "Medium", cls: "border-amber-500/40 bg-amber-500/15 text-amber-200" },
  { value: "high", label: "High", cls: "border-orange-500/40 bg-orange-500/15 text-orange-200" },
  { value: "blocker", label: "Blocker", cls: "border-rose-500/45 bg-rose-500/20 text-rose-200" },
];

export default function IssueModal({ isOpen, onClose, onCreateIssue }) {
  const [title, setTitle] = useState("");
  const [clientOrModule, setClientOrModule] = useState("");
  const [reportedBy, setReportedBy] = useState("");
  const [severity, setSeverity] = useState("medium");
  const [reportedDate, setReportedDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [description, setDescription] = useState("");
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !description.trim() || submitting) return;
    setSubmitting(true);
    try {
      await onCreateIssue({
        title: title.trim(),
        clientOrModule: clientOrModule.trim() || "General",
        reportedBy: reportedBy.trim(),
        severity,
        reportedDate,
        description: description.trim(),
      });
      setTitle("");
      setClientOrModule("");
      setReportedBy("");
      setSeverity("medium");
      setReportedDate(new Date().toISOString().slice(0, 10));
      setDescription("");
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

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
          <div className="flex items-center gap-2.5">
            <div className="rounded-lg bg-amber-500/10 border border-amber-500/25 p-2 text-amber-400">
              <Bug className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">Log Client Issue</h2>
              <p className="text-xs text-zinc-400">
                Record a defect or escalate it directly to your task queue
              </p>
            </div>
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
                Issue Title
              </label>
              <input
                type="text"
                autoFocus
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Checkout webhook times out on Safari"
                className="w-full rounded-lg border border-white/[0.1] bg-[#0c0c10] px-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-zinc-300">
                  Client / Module
                </label>
                <input
                  type="text"
                  value={clientOrModule}
                  onChange={(e) => setClientOrModule(e.target.value)}
                  placeholder="Payments / Acme"
                  className="w-full rounded-lg border border-white/[0.1] bg-[#0c0c10] px-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="flex items-center gap-1 text-xs font-medium text-zinc-300">
                  <User className="h-3.5 w-3.5 text-zinc-400" />
                  Reported By
                </label>
                <input
                  type="text"
                  value={reportedBy}
                  onChange={(e) => setReportedBy(e.target.value)}
                  placeholder="Client / QA name"
                  className="w-full rounded-lg border border-white/[0.1] bg-[#0c0c10] px-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="flex items-center gap-1 text-xs font-medium text-zinc-300">
                  <Calendar className="h-3.5 w-3.5 text-zinc-400" />
                  Reported Date
                </label>
                <input
                  type="date"
                  value={reportedDate}
                  onChange={(e) => setReportedDate(e.target.value)}
                  className="w-full rounded-lg border border-white/[0.1] bg-[#0c0c10] px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-zinc-300">
                Severity
              </label>
              <div className="grid grid-cols-4 gap-2">
                {SEVERITIES.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setSeverity(item.value)}
                    className={`rounded-lg border py-2 text-xs font-medium transition-colors cursor-pointer ${
                      severity === item.value
                        ? item.cls
                        : "border-white/[0.08] bg-[#0c0c10] text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-zinc-300">
                Description &amp; Impact
              </label>
              <textarea
                rows={2}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Steps to reproduce, client impact, or error details..."
                className="w-full rounded-lg border border-white/[0.1] bg-[#0c0c10] px-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-amber-500 focus:outline-none"
              />
            </div>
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
              className="rounded-lg bg-amber-600 px-4 py-1.5 text-xs sm:text-sm font-medium text-white hover:bg-amber-500 disabled:opacity-60 cursor-pointer"
            >
              {submitting ? "Logging..." : "Log Issue"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
