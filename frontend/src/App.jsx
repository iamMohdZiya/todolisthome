import React, { useEffect, useMemo, useState } from "react";
import { Plus, Search, Sparkles, X } from "lucide-react";
import { issuesApi, tasksApi } from "./api";
import { useAuth } from "./context/useAuth";
import AuthScreen from "./components/AuthScreen";
import Navbar from "./components/Navbar";
import StatsBar from "./components/StatsBar";
import TaskCard from "./components/TaskCard";
import IssueSection from "./components/IssueSection";
import TaskModal from "./components/TaskModal";
import IssueModal from "./components/IssueModal";
import SessionsModal from "./components/SessionsModal";
import { getUrgencyMeta } from "./utils/urgency";

const TASK_TABS = [
  { id: "active", label: "Active" },
  { id: "completed", label: "Completed" },
  { id: "all", label: "All" },
];

export default function App() {
  const { user, isAuthenticated, isBootstrapping, logout } = useAuth();

  const [tasks, setTasks] = useState([]);
  const [issues, setIssues] = useState([]);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [loadingData, setLoadingData] = useState(false);
  const [error, setError] = useState("");

  // Home screen filters & modals
  const [taskTab, setTaskTab] = useState("active");
  const [searchQuery, setSearchQuery] = useState("");
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [isIssueModalOpen, setIsIssueModalOpen] = useState(false);
  const [isSessionsModalOpen, setIsSessionsModalOpen] = useState(false);

  useEffect(() => {
    let active = true;

    Promise.resolve().then(() => {
      if (!active) return;
      if (!isAuthenticated) {
        setTasks([]);
        setIssues([]);
        setError("");
        setLoadingData(false);
        return;
      }

      setLoadingData(true);
      setError("");
      Promise.all([tasksApi.list("all"), issuesApi.list()])
        .then(([taskRes, issueRes]) => {
          if (!active) return;
          setTasks(taskRes.tasks || []);
          setIssues(issueRes.issues || []);
        })
        .catch((err) => {
          if (active) {
            setError(err.message || "Failed to load workspace data");
          }
        })
        .finally(() => {
          if (active) setLoadingData(false);
        });
    });

    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  // 1-second live countdown tick
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const stats = useMemo(() => {
    const activeTasks = tasks.filter((t) => t.status !== "completed");
    const urgentCount = activeTasks.filter((t) => {
      const meta = getUrgencyMeta(t, nowMs);
      return meta.isOverdue || meta.isCritical;
    }).length;
    const completedCount = tasks.filter((t) => t.status === "completed").length;
    const openIssuesCount = issues.filter((i) => i.status !== "resolved").length;
    return {
      activeCount: activeTasks.length,
      urgentCount,
      openIssuesCount,
      completedCount,
    };
  }, [tasks, issues, nowMs]);

  const visibleTasks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const filtered = tasks.filter((task) => {
      if (taskTab === "active" && task.status === "completed") return false;
      if (taskTab === "completed" && task.status !== "completed") return false;
      if (query) {
        const hay = `${task.title} ${task.description || ""} ${task.assignedBy || ""}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    return filtered.sort((a, b) => {
      const aDone = a.status === "completed";
      const bDone = b.status === "completed";
      if (aDone !== bDone) return aDone ? 1 : -1;
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      const remA = getUrgencyMeta(a, nowMs).remainingMs;
      const remB = getUrgencyMeta(b, nowMs).remainingMs;
      return remA - remB;
    });
  }, [tasks, taskTab, searchQuery, nowMs]);

  const handleCreateTask = async (payload) => {
    try {
      setError("");
      const { task } = await tasksApi.create(payload);
      setTasks((prev) => [task, ...prev]);
    } catch (err) {
      setError(err.message);
      throw err;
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

  const handleExtendTimer = async (id, extraMins) => {
    try {
      const { task: updated } = await tasksApi.update(id, {
        extendMinutes: extraMins,
      });
      setTasks((prev) => prev.map((t) => (t._id === id ? updated : t)));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCompleteTask = async (id) => {
    try {
      const { task: updated } = await tasksApi.update(id, {
        status: "completed",
      });
      setTasks((prev) => prev.map((t) => (t._id === id ? updated : t)));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleReopenTask = async (id) => {
    try {
      const { task: updated } = await tasksApi.update(id, {
        status: "pending",
      });
      setTasks((prev) => prev.map((t) => (t._id === id ? updated : t)));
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
      setError("");
      const { issue } = await issuesApi.create(payload);
      setIssues((prev) => [issue, ...prev]);
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const handlePromoteIssue = async (issueId, mins) => {
    try {
      const { task, issue } = await issuesApi.promote(issueId, mins);
      setTasks((prev) => [task, ...prev]);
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

  if (isBootstrapping) {
    return (
      <div className="pq-backdrop min-h-screen flex items-center justify-center p-6">
        <div className="pq-glass-elevated rounded-3xl px-8 py-6 flex items-center gap-3.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600">
            <Sparkles className="h-4 w-4 text-white animate-pulse" />
          </div>
          <div>
            <p className="text-sm font-semibold text-white">Restoring your session...</p>
            <p className="text-xs text-slate-400">Verifying workspace credentials</p>
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AuthScreen />;
  }

  return (
    <div className="pq-backdrop min-h-screen flex flex-col">
      <Navbar
        user={user}
        nowMs={nowMs}
        onOpenAddTask={() => setIsTaskModalOpen(true)}
        onOpenAddIssue={() => setIsIssueModalOpen(true)}
        onOpenSessions={() => setIsSessionsModalOpen(true)}
        onLogout={logout}
      />

      <main className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-6 space-y-6 pq-animate-in">
        {error && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-rose-500/40 bg-rose-950/65 px-4 py-3 text-xs sm:text-sm text-rose-200">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError("")}
              className="rounded-lg p-1 text-rose-300 hover:bg-rose-900/50 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <StatsBar
          activeCount={stats.activeCount}
          urgentCount={stats.urgentCount}
          openIssuesCount={stats.openIssuesCount}
          completedCount={stats.completedCount}
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* Left: Task List */}
          <section className="pq-glass rounded-3xl p-5 lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base sm:text-lg font-semibold text-white">
                  Task Queue
                </h2>
                <p className="text-xs text-slate-400">
                  Sorted by pinned priority and soonest deadline
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsTaskModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-3.5 py-2 text-xs font-semibold text-white shadow-md shadow-indigo-950/50 hover:brightness-110 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Task
              </button>
            </div>

            {/* Search & Status Tabs */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="inline-flex rounded-xl border border-slate-800 bg-slate-950/75 p-1 self-start">
                {TASK_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setTaskTab(tab.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                      taskTab === tab.id
                        ? "bg-indigo-600/90 text-white shadow-sm"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="relative flex-1 sm:max-w-xs">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search tasks..."
                  className="w-full rounded-xl border border-slate-800 bg-slate-950/80 pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Task Cards */}
            <div className="space-y-3">
              {loadingData ? (
                <div className="rounded-2xl border border-slate-800/80 py-14 text-center text-xs text-slate-400">
                  Loading your tasks...
                </div>
              ) : visibleTasks.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-800 py-12 px-4 text-center space-y-3">
                  <p className="text-sm text-slate-400">
                    {searchQuery
                      ? "No tasks match your search."
                      : taskTab === "completed"
                        ? "No completed tasks yet."
                        : "Your active queue is clear. Add a task or promote an issue."}
                  </p>
                  {taskTab !== "completed" && !searchQuery && (
                    <button
                      type="button"
                      onClick={() => setIsTaskModalOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/40 bg-indigo-500/15 px-4 py-2 text-xs font-semibold text-indigo-200 hover:bg-indigo-500/25 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Create Your First Task
                    </button>
                  )}
                </div>
              ) : (
                visibleTasks.map((task) => (
                  <TaskCard
                    key={task._id}
                    task={task}
                    nowMs={nowMs}
                    onTogglePin={handleTogglePin}
                    onExtendTimer={handleExtendTimer}
                    onComplete={handleCompleteTask}
                    onReopen={handleReopenTask}
                    onDelete={handleDeleteTask}
                  />
                ))
              )}
            </div>
          </section>

          {/* Right: Client Issues */}
          <div className="lg:col-span-5">
            <IssueSection
              issues={issues}
              onOpenAddIssue={() => setIsIssueModalOpen(true)}
              onPromoteIssue={handlePromoteIssue}
              onStatusChange={handleIssueStatusChange}
              onDeleteIssue={handleDeleteIssue}
            />
          </div>
        </div>
      </main>

      <TaskModal
        isOpen={isTaskModalOpen}
        onClose={() => setIsTaskModalOpen(false)}
        onCreateTask={handleCreateTask}
      />

      <IssueModal
        isOpen={isIssueModalOpen}
        onClose={() => setIsIssueModalOpen(false)}
        onCreateIssue={handleCreateIssue}
      />

      <SessionsModal
        isOpen={isSessionsModalOpen}
        onClose={() => setIsSessionsModalOpen(false)}
      />
    </div>
  );
}
