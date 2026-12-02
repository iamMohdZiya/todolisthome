import React, { useMemo, useState } from "react";
import { ArrowUpRight, Bug, Calendar, Plus, Trash2, User } from "lucide-react";

const SEVERITY_BADGE = {
  blocker: "bg-rose-500/20 text-rose-300 border-rose-500/40",
  high: "bg-orange-500/20 text-orange-300 border-orange-500/40",
  medium: "bg-amber-500/20 text-amber-300 border-amber-500/40",
  low: "bg-slate-700/60 text-slate-300 border-slate-600",
};

const SEVERITY_FILTERS = ["all", "blocker", "high", "medium", "low"];

export default function IssueSection({
  issues,
  onOpenAddIssue,
  onPromoteIssue,
  onStatusChange,
  onDeleteIssue,
}) {
  const [severityFilter, setSeverityFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [timerMins, setTimerMins] = useState(45);

  const filteredIssues = useMemo(() => {
    return issues.filter((issue) => {
      if (severityFilter !== "all" && issue.severity !== severityFilter) {
        return false;
      }
      if (statusFilter !== "all" && issue.status !== statusFilter) {
        return false;
      }
      return true;
    });
  }, [issues, severityFilter, statusFilter]);

  return (
    <section className="pq-glass rounded-3xl p-5 flex flex-col">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Bug className="h-4 w-4 text-amber-300" />
            <h2 className="text-base sm:text-lg font-semibold text-white">
              Client Issues &amp; Bugs
            </h2>
            <span className="rounded-full bg-slate-800/90 border border-slate-700/80 px-2.5 py-0.5 text-[11px] font-medium text-slate-300">
              {issues.length}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Track issues or promote one directly into your timed task queue
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenAddIssue}
          className="inline-flex items-center gap-1 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/20 shrink-0 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Issue
        </button>
      </div>

      {/* Filters & Default Promote Duration */}
      <div className="mb-4 space-y-2.5 rounded-2xl border border-slate-800/80 bg-slate-950/60 p-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {SEVERITY_FILTERS.map((sev) => (
            <button
              key={sev}
              type="button"
              onClick={() => setSeverityFilter(sev)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-medium capitalize transition-all cursor-pointer ${
                severityFilter === sev
                  ? "bg-indigo-500/25 text-indigo-200 border border-indigo-500/40"
                  : "text-slate-400 hover:text-slate-200 border border-transparent"
              }`}
            >
              {sev}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-800/70">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-700/80 bg-slate-900 px-2.5 py-1 text-xs text-slate-200 focus:outline-none"
          >
            <option value="all">All statuses</option>
            <option value="open">Open</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
          </select>

          <label className="flex items-center gap-1.5 text-[11px] text-slate-400">
            Promote timer:
            <input
              type="number"
              min={5}
              max={600}
              value={timerMins}
              onChange={(e) => setTimerMins(Number(e.target.value) || 45)}
              className="w-14 rounded-lg border border-slate-700/80 bg-slate-900 px-2 py-1 text-center font-mono text-xs text-white focus:outline-none"
            />
            <span>m</span>
          </label>
        </div>
      </div>

      {/* Issue Cards */}
      <div className="space-y-3 max-h-[580px] overflow-y-auto pr-1">
        {filteredIssues.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-800 py-10 px-4 text-center space-y-3">
            <p className="text-xs sm:text-sm text-slate-400">
              {issues.length === 0
                ? "No client issues logged yet."
                : "No issues match the selected filters."}
            </p>
            {issues.length === 0 && (
              <button
                type="button"
                onClick={onOpenAddIssue}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/20 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Log First Issue
              </button>
            )}
          </div>
        ) : (
          filteredIssues.map((issue) => (
            <div
              key={issue._id}
              className="rounded-2xl border border-slate-800/90 bg-slate-950/75 p-4 space-y-2.5 hover:border-slate-700 transition-colors"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                        SEVERITY_BADGE[issue.severity] || SEVERITY_BADGE.medium
                      }`}
                    >
                      {issue.severity}
                    </span>
                    <span className="text-xs font-medium text-slate-300">
                      {issue.clientOrModule}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                      <Calendar className="h-3 w-3 text-slate-500" />
                      {new Date(issue.reportedDate).toLocaleDateString()}
                    </span>
                    {issue.reportedBy && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-slate-800/80 border border-slate-700/70 px-2 py-0.5 text-[11px] text-slate-300">
                        <User className="h-3 w-3 text-amber-300" />
                        Reported by {issue.reportedBy}
                      </span>
                    )}
                  </div>
                  <h4 className="mt-1.5 text-sm font-semibold text-white">
                    {issue.title}
                  </h4>
                </div>

                <select
                  value={issue.status}
                  onChange={(e) => onStatusChange(issue._id, e.target.value)}
                  className="rounded-lg border border-slate-700/80 bg-slate-900 px-2 py-1 text-[11px] text-slate-200 focus:outline-none shrink-0"
                >
                  <option value="open">Open</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                </select>
              </div>

              <p className="text-xs leading-relaxed text-slate-300/90">
                {issue.description}
              </p>

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => onPromoteIssue(issue._id, timerMins)}
                  className="inline-flex items-center gap-1 rounded-xl bg-amber-500/15 border border-amber-500/35 px-3 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-500/25 cursor-pointer"
                >
                  <ArrowUpRight className="h-3.5 w-3.5" />
                  Action This ({timerMins}m)
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteIssue(issue._id)}
                  aria-label="Remove issue"
                  className="inline-flex items-center gap-1 rounded-lg p-1.5 text-slate-500 hover:bg-rose-950/50 hover:text-rose-300 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
