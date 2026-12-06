import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Plus, RefreshCw, Search, X } from "lucide-react";
import { authApi, issuesApi, tasksApi } from "./api";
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
  { id: "delegated", label: "Assigned by Me" },
];

export default function App() {
  const { user, isAuthenticated, isBootstrapping, logout } = useAuth();

  const [tasks, setTasks] = useState([]);
  const [delegatedTasks, setDelegatedTasks] = useState([]);
  const [workspaceUsers, setWorkspaceUsers] = useState([]);
  const [issues, setIssues] = useState([]);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [loadingData, setLoadingData] = useState(false);
  const [refreshingTasks, setRefreshingTasks] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Filters & modals
  const [taskTab, setTaskTab] = useState("active");
  const [urgentOnly, setUrgentOnly] = useState(false);
  const [issueStatusFilter, setIssueStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [isIssueModalOpen, setIsIssueModalOpen] = useState(false);
  const [isSessionsModalOpen, setIsSessionsModalOpen] = useState(false);

  const searchInputRef = useRef(null);

  useEffect(() => {
    let active = true;

    Promise.resolve().then(() => {
      if (!active) return;
      if (!isAuthenticated) {
        setTasks([]);
        setDelegatedTasks([]);
        setWorkspaceUsers([]);
        setIssues([]);
        setError("");
        setNotice("");
        setLoadingData(false);
        return;
      }

      setLoadingData(true);
      setError("");
      Promise.all([
        tasksApi.list("all"),
        tasksApi.list("all", "delegated"),
        issuesApi.list(),
        authApi.users(),
      ])
        .then(([taskRes, delegatedRes, issueRes, usersRes]) => {
          if (!active) return;
          setTasks(taskRes.tasks || []);
          setDelegatedTasks(delegatedRes.tasks || []);
          setIssues(issueRes.issues || []);
          setWorkspaceUsers(usersRes.users || []);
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

  const refreshTaskLists = useCallback(
    async (showSpinner = false) => {
      if (!isAuthenticated) return;
      if (showSpinner) setRefreshingTasks(true);
      try {
        const [taskRes, delegatedRes, issueRes] = await Promise.all([
          tasksApi.list("all"),
          tasksApi.list("all", "delegated"),
          issuesApi.list(),
        ]);
        setTasks(taskRes.tasks || []);
        setDelegatedTasks(delegatedRes.tasks || []);
        setIssues(issueRes.issues || []);
      } catch {
        // Silent background sync failure; explicit user actions surface errors
      } finally {
        if (showSpinner) setRefreshingTasks(false);
      }
    },
    [isAuthenticated]
  );

  // Periodically sync tasks & delegated progress while tab is active
  useEffect(() => {
    if (!isAuthenticated) return;
    const id = setInterval(() => {
      if (document.visibilityState === "visible") {
        refreshTaskLists(false);
      }
    }, 12000);
    return () => clearInterval(id);
  }, [isAuthenticated, refreshTaskLists]);

  // Keyboard shortcuts: "n" for new task, "/" to focus search
  useEffect(() => {
    if (!isAuthenticated) return;
    const onKeyDown = (e) => {
      if (isTaskModalOpen || isIssueModalOpen || isSessionsModalOpen) return;
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select" || e.target?.isContentEditable) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === "/") {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === "n" || e.key === "N") {
        e.preventDefault();
        setEditingTask(null);
        setIsTaskModalOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isAuthenticated, isTaskModalOpen, isIssueModalOpen, isSessionsModalOpen]);

  const delegatedSummary = useMemo(() => {
    let notStarted = 0;
    let inProgress = 0;
    let completed = 0;
    for (const t of delegatedTasks) {
      if (t.status === "completed") completed += 1;
      else if (t.status === "in_progress" || (Number(t.progress) || 0) > 0) {
        inProgress += 1;
      } else {
        notStarted += 1;
      }
    }
    return { notStarted, inProgress, completed };
  }, [delegatedTasks]);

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
    const sourceList = taskTab === "delegated" ? delegatedTasks : tasks;

    const filtered = sourceList.filter((task) => {
      if (taskTab === "active" && task.status === "completed") return false;
      if (taskTab === "completed" && task.status !== "completed") return false;
      if (urgentOnly && taskTab === "active") {
        const meta = getUrgencyMeta(task, nowMs);
        if (!meta.isOverdue && !meta.isCritical) return false;
      }
      if (query) {
        const hay = `${task.title} ${task.description || ""} ${
          task.assignedBy || ""
        } ${task.user?.name || ""} ${task.progressNote || ""}`.toLowerCase();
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
  }, [tasks, delegatedTasks, taskTab, urgentOnly, searchQuery, nowMs]);

  const replaceTaskInState = (updated) => {
    const assigneeId = String(updated.user?._id || updated.user || "");
    const isMine = assigneeId === String(user?.id || "");
    const isCreatedByMe =
      String(updated.createdBy?._id || updated.createdBy || "") ===
      String(user?.id || "");

    setTasks((prev) => {
      const exists = prev.some((t) => t._id === updated._id);
      if (isMine) {
        return exists
          ? prev.map((t) => (t._id === updated._id ? updated : t))
          : [updated, ...prev];
      }
      return prev.filter((t) => t._id !== updated._id);
    });

    setDelegatedTasks((prev) => {
      const exists = prev.some((t) => t._id === updated._id);
      if (!isMine && isCreatedByMe) {
        return exists
          ? prev.map((t) => (t._id === updated._id ? updated : t))
          : [updated, ...prev];
      }
      return prev.filter((t) => t._id !== updated._id);
    });

    if (updated.linkedIssue?._id && updated.linkedIssue?.status) {
      const linkedId = String(updated.linkedIssue._id);
      setIssues((prev) =>
        prev.map((issue) =>
          String(issue._id) === linkedId
            ? { ...issue, status: updated.linkedIssue.status }
            : issue
        )
      );
    }
  };

  const openNewTaskModal = () => {
    setEditingTask(null);
    setIsTaskModalOpen(true);
  };

  const openEditTaskModal = (task) => {
    setEditingTask(task);
    setIsTaskModalOpen(true);
  };

  const handleCreateTask = async (payload) => {
    try {
      setError("");
      setNotice("");
      const { task } = await tasksApi.create(payload);
      const assigneeId = String(task.user?._id || task.user || "");
      if (assigneeId && assigneeId !== String(user?.id)) {
        setDelegatedTasks((prev) => [task, ...prev]);
        setNotice(
          `Assigned "${task.title}" to ${task.user?.name || "teammate"}.`
        );
      } else {
        setTasks((prev) => [task, ...prev]);
      }
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const handleUpdateTask = async (id, payload) => {
    try {
      setError("");
      const { task: updated } = await tasksApi.update(id, payload);
      replaceTaskInState(updated);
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
      replaceTaskInState(updated);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleExtendTimer = async (id, extraMins) => {
    try {
      const { task: updated } = await tasksApi.update(id, {
        extendMinutes: extraMins,
      });
      replaceTaskInState(updated);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUpdateProgress = async (id, payload) => {
    try {
      setError("");
      const { task: updated } = await tasksApi.update(id, payload);
      replaceTaskInState(updated);
      if (updated.status === "completed" && updated.linkedIssue?._id) {
        setNotice(
          `Completed "${updated.title}" and marked the linked issue as resolved.`
        );
      }
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const handleCompleteTask = async (id) => {
    try {
      const { task: updated } = await tasksApi.update(id, {
        status: "completed",
      });
      replaceTaskInState(updated);
      if (updated.linkedIssue?._id && updated.linkedIssue?.status) {
        setNotice(
          `Completed "${updated.title}" and marked the linked issue as resolved.`
        );
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleReopenTask = async (id) => {
    try {
      const { task: updated } = await tasksApi.update(id, {
        status: "pending",
      });
      replaceTaskInState(updated);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteTask = async (id) => {
    try {
      await tasksApi.remove(id);
      setTasks((prev) => prev.filter((t) => t._id !== id));
      setDelegatedTasks((prev) => prev.filter((t) => t._id !== id));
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
      setNotice(`Escalated issue into a ${mins}m timed task.`);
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

  const handleSelectStat = (statId) => {
    if (statId === "active") {
      setTaskTab("active");
      setUrgentOnly(false);
    } else if (statId === "urgent") {
      setTaskTab("active");
      setUrgentOnly((prev) => (taskTab === "active" ? !prev : true));
    } else if (statId === "completed") {
      setTaskTab("completed");
      setUrgentOnly(false);
    } else if (statId === "issues") {
      setIssueStatusFilter((prev) => (prev === "open" ? "all" : "open"));
    }
  };

  if (isBootstrapping) {
    return (
      <div className="pq-backdrop min-h-screen flex items-center justify-center p-6">
        <div className="pq-glass-elevated rounded-2xl px-6 py-5 flex items-center gap-3">
          <span className="h-4 w-4 rounded-full border-2 border-indigo-400/30 border-t-indigo-400 animate-spin" />
          <div>
            <p className="text-sm font-medium text-white">Restoring session...</p>
            <p className="text-xs text-zinc-400">Verifying workspace credentials</p>
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AuthScreen />;
  }

  const activeHighlight =
    taskTab === "active" && urgentOnly
      ? "urgent"
      : taskTab === "active"
        ? "active"
        : taskTab === "completed"
          ? "completed"
          : issueStatusFilter === "open"
            ? "issues"
            : null;

  return (
    <div className="pq-backdrop min-h-screen flex flex-col">
      <Navbar
        user={user}
        nowMs={nowMs}
        onOpenAddTask={openNewTaskModal}
        onOpenAddIssue={() => setIsIssueModalOpen(true)}
        onOpenSessions={() => setIsSessionsModalOpen(true)}
        onLogout={logout}
      />

      <main className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-5 space-y-5 pq-animate-in">
        {error && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-500/35 bg-rose-950/50 px-4 py-2.5 text-xs sm:text-sm text-rose-200">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError("")}
              className="rounded-md p-1 text-rose-300 hover:bg-rose-900/40 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {notice && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-950/40 px-4 py-2.5 text-xs sm:text-sm text-emerald-200">
            <span>{typeof notice === "string" ? notice : notice.text}</span>
            <div className="flex items-center gap-2 shrink-0">
              {typeof notice === "object" && notice.actionLabel && (
                <button
                  type="button"
                  onClick={notice.onAction}
                  className="rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-1 text-xs font-medium text-emerald-200 hover:bg-emerald-500/25 cursor-pointer"
                >
                  {notice.actionLabel}
                </button>
              )}
              <button
                type="button"
                onClick={() => setNotice("")}
                className="rounded-md p-1 text-emerald-300 hover:bg-emerald-900/40 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        <StatsBar
          activeCount={stats.activeCount}
          urgentCount={stats.urgentCount}
          openIssuesCount={stats.openIssuesCount}
          completedCount={stats.completedCount}
          activeHighlight={activeHighlight}
          onSelectStat={handleSelectStat}
        />

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
          {/* Left: Task Queue */}
          <section className="pq-glass rounded-2xl p-4 sm:p-5 lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm sm:text-base font-semibold text-white tracking-tight">
                    Task Queue
                  </h2>
                  {urgentOnly && taskTab === "active" && (
                    <button
                      type="button"
                      onClick={() => setUrgentOnly(false)}
                      className="inline-flex items-center gap-1 rounded-md border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[11px] font-medium text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                    >
                      Urgent only
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Prioritized by pin status and closest deadline
                </p>
              </div>

              <button
                type="button"
                onClick={openNewTaskModal}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Task
              </button>
            </div>

            {/* Search & Status Tabs */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="inline-flex flex-wrap rounded-lg border border-white/[0.08] bg-[#0c0c10] p-1 self-start">
                {TASK_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setTaskTab(tab.id);
                      if (tab.id !== "active") setUrgentOnly(false);
                      if (tab.id === "delegated") {
                        refreshTaskLists(false);
                      }
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      taskTab === tab.id
                        ? "bg-white/[0.1] text-white"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    {tab.label}
                    {tab.id === "delegated" && delegatedTasks.length > 0 && (
                      <span className="rounded bg-white/[0.1] px-1.5 py-0.2 font-mono text-[10px] text-zinc-200">
                        {delegatedTasks.length}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5 flex-1 sm:max-w-xs">
                <div className="relative flex-1">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-500" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search tasks... ( / )"
                    className="w-full rounded-lg border border-white/[0.08] bg-[#0c0c10] pl-8 pr-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => refreshTaskLists(true)}
                  title="Sync tasks & teammate progress"
                  className="rounded-lg border border-white/[0.08] bg-[#0c0c10] p-1.5 text-zinc-400 hover:text-white hover:border-white/[0.16] cursor-pointer shrink-0"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${refreshingTasks ? "animate-spin text-indigo-400" : ""}`}
                  />
                </button>
              </div>
            </div>

            {taskTab === "delegated" && delegatedTasks.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.07] bg-[#0c0c10] px-3.5 py-2 text-xs">
                <span className="text-zinc-400 font-medium">
                  Delegated progress
                </span>
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium">
                  <span className="rounded-md border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 text-zinc-300">
                    Not Started: {delegatedSummary.notStarted}
                  </span>
                  <span className="rounded-md border border-indigo-500/30 bg-indigo-500/15 px-2 py-0.5 text-indigo-200">
                    In Progress: {delegatedSummary.inProgress}
                  </span>
                  <span className="rounded-md border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-emerald-300">
                    Completed: {delegatedSummary.completed}
                  </span>
                </div>
              </div>
            )}

            {/* Task Cards */}
            <div className="space-y-2.5">
              {loadingData ? (
                <div className="rounded-xl border border-white/[0.06] py-14 text-center text-xs text-zinc-400">
                  Loading workspace tasks...
                </div>
              ) : visibleTasks.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/[0.1] py-12 px-4 text-center space-y-3">
                  <p className="text-xs sm:text-sm text-zinc-400">
                    {searchQuery
                      ? "No tasks match your search."
                      : urgentOnly
                        ? "No urgent or overdue tasks right now."
                        : taskTab === "completed"
                          ? "No completed tasks yet."
                          : taskTab === "delegated"
                            ? "You haven't assigned any tasks to teammates yet."
                            : "Your active queue is clear. Add a task or escalate an issue."}
                  </p>
                  {taskTab !== "completed" && !searchQuery && !urgentOnly && (
                    <button
                      type="button"
                      onClick={openNewTaskModal}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/35 bg-indigo-500/15 px-3.5 py-1.5 text-xs font-medium text-indigo-200 hover:bg-indigo-500/25 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {taskTab === "delegated"
                        ? "Assign a Task"
                        : "Create First Task"}
                    </button>
                  )}
                </div>
              ) : (
                visibleTasks.map((task) => (
                  <TaskCard
                    key={task._id}
                    task={task}
                    nowMs={nowMs}
                    currentUserId={user?.id}
                    isDelegatedView={taskTab === "delegated"}
                    onEdit={openEditTaskModal}
                    onTogglePin={handleTogglePin}
                    onExtendTimer={handleExtendTimer}
                    onUpdateProgress={handleUpdateProgress}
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
              statusFilter={issueStatusFilter}
              onStatusFilterChange={setIssueStatusFilter}
              onOpenAddIssue={() => setIsIssueModalOpen(true)}
              onPromoteIssue={handlePromoteIssue}
              onStatusChange={handleIssueStatusChange}
              onDeleteIssue={handleDeleteIssue}
            />
          </div>
        </div>
      </main>

      <TaskModal
        key={editingTask?._id || (isTaskModalOpen ? "new" : "closed")}
        isOpen={isTaskModalOpen}
        onClose={() => {
          setIsTaskModalOpen(false);
          setEditingTask(null);
        }}
        onCreateTask={handleCreateTask}
        onUpdateTask={handleUpdateTask}
        initialTask={editingTask}
        users={workspaceUsers}
        currentUser={user}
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
