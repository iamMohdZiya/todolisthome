import React, { useEffect, useMemo, useState } from "react";
import { issuesApi, tasksApi } from "./api";
import TaskCard from "./components/TaskCard";
import IssueSection from "./components/IssueSection";
import { getUrgencyMeta } from "./utils/urgency";

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [issues, setIssues] = useState([]);
  const [nowMs, setNowMs] = useState(Date.now());
  const [error, setError] = useState("");

  // New task form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [isPinned, setIsPinned] = useState(false);

  const loadAll = async () => {
    try {
      setError("");
      const [taskRes, issueRes] = await Promise.all([tasksApi.list(), issuesApi.list()]);
      setTasks(taskRes.tasks || []);
      setIssues(issueRes.issues || []);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  // 1-second live countdown tick
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  // Dynamically re-order: pinned first, then soonest deadline (least time left)
  const orderedTasks = useMemo(() => {
    return [...tasks].sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      const remA = getUrgencyMeta(a, nowMs).remainingMs;
      const remB = getUrgencyMeta(b, nowMs).remainingMs;
      return remA - remB;
    });
  }, [tasks, nowMs]);

  const handleAddTask = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    try {
      const mins = Number(durationMinutes) || 30;
      const deadline = new Date(Date.now() + mins * 60 * 1000).toISOString();
      const { task } = await tasksApi.create({
        title: title.trim(),
        description: description.trim(),
        durationMinutes: mins,
        deadline,
        isPinned,
      });
      setTasks((prev) => [...prev, task]);
      setTitle("");
      setDescription("");
      setIsPinned(false);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleTogglePin = async (task) => {
    try {
      const { task: updated } = await tasksApi.update(task._id, {
        isPinned: !task.isPinned,
      });
      setTasks((prev) => prev.map((t) => (t._id === task._id ? updated : t)));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCompleteTask = async (id) => {
    try {
      await tasksApi.update(id, { status: "completed" });
      setTasks((prev) => prev.filter((t) => t._id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteTask = async (id) => {
    try {
      await tasksApi.remove(id);
      setTasks((prev) => prev.filter((t) => t._id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateIssue = async (payload) => {
    try {
      const { issue } = await issuesApi.create(payload);
      setIssues((prev) => [issue, ...prev]);
    } catch (err) {
      setError(err.message);
    }
  };

  const handlePromoteIssue = async (issueId, mins) => {
    try {
      const { task, issue } = await issuesApi.promote(issueId, mins);
      setTasks((prev) => [...prev, task]);
      setIssues((prev) => prev.map((i) => (i._id === issueId ? issue : i)));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleIssueStatusChange = async (issueId, status) => {
    try {
      const { issue } = await issuesApi.update(issueId, { status });
      setIssues((prev) => prev.map((i) => (i._id === issueId ? issue : i)));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteIssue = async (issueId) => {
    try {
      await issuesApi.remove(issueId);
      setIssues((prev) => prev.filter((i) => i._id !== issueId));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Urgency Queue & Client Issues
            </h1>
            <p className="text-sm text-slate-400">
              Tasks auto-sort by remaining time and shift red as deadlines close in
            </p>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 font-mono text-xs text-slate-300">
            {new Date(nowMs).toLocaleTimeString()}
          </div>
        </header>

        {error && (
          <div className="rounded-xl border border-red-500/40 bg-red-950/60 px-4 py-3 text-sm text-red-200">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Timed To-Do Queue */}
          <div className="space-y-4 lg:col-span-7">
            <form
              onSubmit={handleAddTask}
              className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-3"
            >
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  placeholder="What do you need to do?"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                  required
                />
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={1}
                    max={1440}
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(e.target.value)}
                    className="w-20 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                  />
                  <span className="text-xs text-slate-400">mins</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[15, 30, 60, 120].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setDurationMinutes(preset)}
                    className={`rounded-md px-2.5 py-1 text-xs border cursor-pointer ${
                      Number(durationMinutes) === preset
                        ? "border-sky-500 bg-sky-500/20 text-sky-200"
                        : "border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {preset}m
                  </button>
                ))}
              </div>

              <input
                type="text"
                placeholder="Optional note or context..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
              />

              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPinned}
                    onChange={(e) => setIsPinned(e.target.checked)}
                    className="rounded border-slate-700 bg-slate-950"
                  />
                  Pin to top
                </label>

                <button
                  type="submit"
                  className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white hover:bg-sky-500 cursor-pointer"
                >
                  Start Task Timer
                </button>
              </div>
            </form>

            <div className="space-y-3">
              {orderedTasks.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-800 py-12 text-center text-sm text-slate-500">
                  No active tasks. Add one above or promote a client issue.
                </div>
              ) : (
                orderedTasks.map((task) => (
                  <TaskCard
                    key={task._id}
                    task={task}
                    nowMs={nowMs}
                    onTogglePin={handleTogglePin}
                    onComplete={handleCompleteTask}
                    onDelete={handleDeleteTask}
                  />
                ))
              )}
            </div>
          </div>

          {/* Right: Client Issues & Bugs */}
          <div className="lg:col-span-5">
            <IssueSection
              issues={issues}
              onCreateIssue={handleCreateIssue}
              onPromoteIssue={handlePromoteIssue}
              onStatusChange={handleIssueStatusChange}
              onDeleteIssue={handleDeleteIssue}
            />
          </div>
        </div>
      </div>
    </div>
  );
}