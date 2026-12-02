import React, { useState } from "react";

const SEVERITY_BADGE = {
  blocker: "bg-red-500/20 text-red-300 border-red-500/40",
  high: "bg-orange-500/20 text-orange-300 border-orange-500/40",
  medium: "bg-amber-500/20 text-amber-300 border-amber-500/40",
  low: "bg-slate-700/60 text-slate-300 border-slate-600",
};

export default function IssueSection({
  issues,
  onCreateIssue,
  onPromoteIssue,
  onStatusChange,
  onDeleteIssue,
}) {
  const [title, setTitle] = useState("");
  const [clientOrModule, setClientOrModule] = useState("");
  const [severity, setSeverity] = useState("medium");
  const [reportedDate, setReportedDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [description, setDescription] = useState("");
  const [timerMins, setTimerMins] = useState(45);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;

    await onCreateIssue({
      title: title.trim(),
      clientOrModule: clientOrModule.trim() || "General",
      severity,
      reportedDate,
      description: description.trim(),
    });

    setTitle("");
    setDescription("");
  };

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white">Client Issues & Bugs</h2>
          <p className="text-xs text-slate-400">
            Log issues with date & description, or promote one to a timed task
          </p>
        </div>
        <span className="rounded-full bg-slate-800 px-3 py-1 text-xs font-medium text-slate-300">
          {issues.length} logged
        </span>
      </div>

      <form onSubmit={handleSubmit} className="mb-5 space-y-3">
        <input
          type="text"
          placeholder="Bug / Issue title..."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
          required
        />

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <input
            type="text"
            placeholder="Client / Module"
            value={clientOrModule}
            onChange={(e) => setClientOrModule(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
          />
          <select
            value={severity}
            onChange={(e) => setSeverity(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="blocker">Blocker</option>
          </select>
          <input
            type="date"
            value={reportedDate}
            onChange={(e) => setReportedDate(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <textarea
          rows={2}
          placeholder="Describe the issue, reproduction steps, or impact..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
          required
        />

        <div className="flex items-center justify-between gap-2">
          <label className="flex items-center gap-2 text-xs text-slate-400">
            Default fix timer (mins):
            <input
              type="number"
              min={5}
              max={600}
              value={timerMins}
              onChange={(e) => setTimerMins(Number(e.target.value) || 45)}
              className="w-16 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-white"
            />
          </label>
          <button
            type="submit"
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 cursor-pointer"
          >
            Add Issue
          </button>
        </div>
      </form>

      <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
        {issues.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">
            No client issues logged yet.
          </p>
        ) : (
          issues.map((issue) => (
            <div
              key={issue._id}
              className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5 space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded border px-2 py-0.5 text-[11px] font-medium uppercase ${
                        SEVERITY_BADGE[issue.severity] || SEVERITY_BADGE.medium
                      }`}
                    >
                      {issue.severity}
                    </span>
                    <span className="text-xs text-slate-400">
                      {issue.clientOrModule}
                    </span>
                    <span className="text-xs text-slate-500">
                      • {new Date(issue.reportedDate).toLocaleDateString()}
                    </span>
                  </div>
                  <h4 className="mt-1 font-medium text-white">{issue.title}</h4>
                </div>

                <select
                  value={issue.status}
                  onChange={(e) => onStatusChange(issue._id, e.target.value)}
                  className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-slate-200"
                >
                  <option value="open">Open</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                </select>
              </div>

              <p className="text-xs leading-relaxed text-slate-300">
                {issue.description}
              </p>

              <div className="flex items-center justify-between pt-1">
                <button
                  onClick={() => onPromoteIssue(issue._id, timerMins)}
                  className="rounded-lg bg-amber-500/15 border border-amber-500/40 px-2.5 py-1 text-xs font-medium text-amber-300 hover:bg-amber-500/25 cursor-pointer"
                >
                  Action This ({timerMins}m timer)
                </button>
                <button
                  onClick={() => onDeleteIssue(issue._id)}
                  className="text-xs text-slate-500 hover:text-red-400 cursor-pointer"
                >
                  Remove
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}