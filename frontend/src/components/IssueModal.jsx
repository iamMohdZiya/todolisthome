import React, { useEffect, useState } from "react";
import { Bug, Calendar, User, X } from "lucide-react";

const SEVERITIES = [
  { value: "low", label: "Low", cls: "border-slate-600 bg-slate-800 text-slate-200" },
  { value: "medium", label: "Medium", cls: "border-amber-500/40 bg-amber-500/15 text-amber-200" },
  { value: "high", label: "High", cls: "border-orange-500/40 bg-orange-500/15 text-orange-200" },
  { value: "blocker", label: "Blocker", cls: "border-rose-500/50 bg-rose-500/20 text-rose-200" },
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="pq-glass-elevated w-full max-w-lg rounded-3xl p-6 pq-animate-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-amber-500/15 border border-amber-500/30 p-2 text-amber-300">
              <Bug className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">Log Client Issue</h2>
              <p className="text-xs text-slate-400">
                Track a bug or escalate it directly to your task timer
              </p>
            </div>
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
              Issue Title
            </label>
            <input
              type="text"
              autoFocus
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Checkout webhook times out on Safari"
              className="w-full rounded-xl border border-slate-700/80 bg-slate-950/90 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                Client / Module
              </label>
              <input
                type="text"
                value={clientOrModule}
                onChange={(e) => setClientOrModule(e.target.value)}
                placeholder="Payments / Acme"
                className="w-full rounded-xl border border-slate-700/80 bg-slate-950/90 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="flex items-center gap-1 text-xs font-medium text-slate-300">
                <User className="h-3.5 w-3.5 text-amber-300" />
                Reported By
              </label>
              <input
                type="text"
                value={reportedBy}
                onChange={(e) => setReportedBy(e.target.value)}
                placeholder="Client / QA name"
                className="w-full rounded-xl border border-slate-700/80 bg-slate-950/90 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="flex items-center gap-1 text-xs font-medium text-slate-300">
                <Calendar className="h-3.5 w-3.5 text-amber-300" />
                Reported Date
              </label>
              <input
                type="date"
                value={reportedDate}
                onChange={(e) => setReportedDate(e.target.value)}
                className="w-full rounded-xl border border-slate-700/80 bg-slate-950/90 px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-300">
              Severity
            </label>
            <div className="grid grid-cols-4 gap-2">
              {SEVERITIES.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setSeverity(item.value)}
                  className={`rounded-xl border py-2 text-xs font-semibold transition-all cursor-pointer ${
                    severity === item.value
                      ? item.cls
                      : "border-slate-800 bg-slate-950/70 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-300">
              Description &amp; Impact
            </label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Steps to reproduce, client impact, or error details..."
              className="w-full rounded-xl border border-slate-700/80 bg-slate-950/90 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-amber-500 focus:outline-none"
            />
          </div>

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
              className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 px-5 py-2 text-xs sm:text-sm font-semibold text-white shadow-md shadow-amber-950/50 hover:brightness-110 disabled:opacity-60 cursor-pointer"
            >
              {submitting ? "Logging..." : "Add Issue"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
