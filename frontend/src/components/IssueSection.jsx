import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  Bug,
  Calendar,
  CheckCircle2,
  Lock,
  Plus,
  Search,
  Trash2,
  User,
} from "lucide-react";

const SEVERITY_META = {
  blocker: {
    badge: "bg-rose-500/15 text-rose-300 border-rose-500/30",
    border: "border-l-rose-500",
  },
  high: {
    badge: "bg-orange-500/15 text-orange-300 border-orange-500/30",
    border: "border-l-orange-500",
  },
  medium: {
    badge: "bg-amber-500/10 text-amber-300 border-amber-500/25",
    border: "border-l-amber-400",
  },
  low: {
    badge: "bg-white/[0.05] text-zinc-300 border-white/[0.1]",
    border: "border-l-zinc-500",
  },
};

const SEVERITY_FILTERS = ["all", "blocker", "high", "medium", "low"];

export default function IssueSection({
  issues,
  statusFilter: controlledStatus,
  onStatusFilterChange,
  onOpenAddIssue,
  onPromoteIssue,
  onStatusChange,
  onDeleteIssue,
}) {
  const [severityFilter, setSeverityFilter] = useState("all");
  const [internalStatus, setInternalStatus] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [timerMins, setTimerMins] = useState(45);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const statusFilter =
    controlledStatus !== undefined ? controlledStatus : internalStatus;
  const setStatusFilter = (val) => {
    if (onStatusFilterChange) onStatusFilterChange(val);
    else setInternalStatus(val);
  };

  useEffect(() => {
    if (!confirmDeleteId) return;
    const t = setTimeout(() => setConfirmDeleteId(null), 3500);
    return () => clearTimeout(t);
  }, [confirmDeleteId]);

  const filteredIssues = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return issues.filter((issue) => {
      if (severityFilter !== "all" && issue.severity !== severityFilter) {
        return false;
      }
      if (statusFilter !== "all" && issue.status !== statusFilter) {
        return false;
      }
      if (q) {
        const hay = `${issue.title} ${issue.description || ""} ${
          issue.clientOrModule || ""
        } ${issue.reportedBy || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [issues, severityFilter, statusFilter, searchQuery]);

  return (
    <section className="pq-glass rounded-2xl p-4 sm:p-5 flex flex-col">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Bug className="h-4 w-4 text-amber-400" />
            <h2 className="text-sm sm:text-base font-semibold text-white tracking-tight">
              Client Issues
            </h2>
            <span className="rounded-md bg-white/[0.06] border border-white/[0.08] px-2 py-0.5 font-mono text-[11px] font-medium text-zinc-300">
              {filteredIssues.length}
            </span>
          </div>
          <p className="text-xs text-zinc-500 mt-0.5">
            Triage reports or escalate directly to a timed task
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenAddIssue}
          className="inline-flex items-center gap-1 rounded-lg border border-white/[0.1] bg-white/[0.04] px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/[0.08] shrink-0 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5 text-amber-400" />
          Log Issue
        </button>
      </div>

      {/* Filters, Search & Default Promote Duration */}
      <div className="mb-4 space-y-2.5 rounded-xl border border-white/[0.07] bg-[#0c0c10] p-2.5">
        <div className="flex flex-wrap items-center gap-1">
          {SEVERITY_FILTERS.map((sev) => (
            <button
              key={sev}
              type="button"
              onClick={() => setSeverityFilter(sev)}
              className={`rounded-md px-2.5 py-1 text-[11px] font-medium capitalize transition-colors cursor-pointer ${
                severityFilter === sev
                  ? "bg-white/[0.1] text-white"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {sev}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search bugs, client, reporter..."
            className="w-full rounded-lg border border-white/[0.09] bg-[#141419] pl-8 pr-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/[0.06]">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-white/[0.09] bg-[#141419] px-2.5 py-1 text-xs text-zinc-200 focus:border-indigo-500 focus:outline-none"
          >
            <option value="all">All statuses</option>
            <option value="open">Open</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
          </select>

          <label className="flex items-center gap-1.5 text-[11px] text-zinc-400">
            Escalate timer:
            <input
              type="number"
              min={5}
              max={600}
              value={timerMins}
              onChange={(e) => setTimerMins(Number(e.target.value) || 45)}
              className="w-14 rounded-lg border border-white/[0.09] bg-[#141419] px-2 py-1 text-center font-mono text-xs text-white focus:border-indigo-500 focus:outline-none"
            />
            <span className="text-zinc-500">m</span>
          </label>
        </div>
      </div>

      {/* Issue Cards */}
      <div className="space-y-2.5 max-h-[600px] overflow-y-auto pr-1">
        {filteredIssues.length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/[0.1] py-10 px-4 text-center space-y-3">
            <p className="text-xs text-zinc-400">
              {issues.length === 0
                ? "No client issues logged yet."
                : "No issues match the selected filters."}
            </p>
            {issues.length === 0 && (
              <button
                type="button"
                onClick={onOpenAddIssue}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/[0.08] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5 text-amber-400" />
                Log First Issue
              </button>
            )}
          </div>
        ) : (
          filteredIssues.map((issue) => {
            const sev = SEVERITY_META[issue.severity] || SEVERITY_META.medium;
            const isResolved = issue.status === "resolved";
            const isConfirming = !isResolved && confirmDeleteId === issue._id;

            return (
              <article
                key={issue._id}
                className={`rounded-xl border border-white/[0.08] border-l-2 ${sev.border} bg-[#141419] p-3.5 space-y-2 hover:border-white/[0.14] transition-colors`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${sev.badge}`}
                      >
                        {issue.severity}
                      </span>
                      <span className="text-xs font-medium text-zinc-300">
                        {issue.clientOrModule}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500">
                        <Calendar className="h-3 w-3" />
                        {new Date(issue.reportedDate).toLocaleDateString()}
                      </span>
                      {issue.reportedBy && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-white/[0.04] border border-white/[0.07] px-1.5 py-0.5 text-[11px] text-zinc-300">
                          <User className="h-2.5 w-2.5 text-zinc-400" />
                          {issue.reportedBy}
                        </span>
                      )}
                    </div>
                    <h4 className="mt-1.5 text-sm font-semibold text-zinc-100 leading-snug">
                      {issue.title}
                    </h4>
                  </div>

                  <select
                    value={issue.status}
                    onChange={(e) => onStatusChange(issue._id, e.target.value)}
                    className="rounded-lg border border-white/[0.09] bg-[#0c0c10] px-2 py-1 text-[11px] text-zinc-200 focus:border-indigo-500 focus:outline-none shrink-0"
                  >
                    <option value="open">Open</option>
                    <option value="in_progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                  </select>
                </div>

                <p className="text-xs leading-relaxed text-zinc-400">
                  {issue.description}
                </p>

                <div className="flex items-center justify-between pt-1 border-t border-white/[0.05]">
                  {isResolved ? (
                    <>
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Resolved
                      </span>
                      <span
                        title="Resolved bugs cannot be escalated or deleted"
                        className="inline-flex items-center gap-1 text-[11px] text-zinc-500"
                      >
                        <Lock className="h-3 w-3" />
                        Locked
                      </span>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => onPromoteIssue(issue._id, timerMins)}
                        className="inline-flex items-center gap-1 rounded-lg border border-amber-500/25 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-200 hover:bg-amber-500/20 cursor-pointer"
                      >
                        <ArrowUpRight className="h-3.5 w-3.5" />
                        Escalate to Task ({timerMins}m)
                      </button>

                      {isConfirming ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDeleteId(null);
                              onDeleteIssue(issue._id);
                            }}
                            className="rounded-md bg-rose-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-rose-500 cursor-pointer"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-md border border-white/[0.1] px-2 py-1 text-[11px] text-zinc-400 hover:text-zinc-200 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(issue._id)}
                          aria-label="Remove issue"
                          title="Remove issue"
                          className="inline-flex items-center rounded-lg p-1 text-zinc-500 hover:bg-rose-500/10 hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </>
                  )}
                </div>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
