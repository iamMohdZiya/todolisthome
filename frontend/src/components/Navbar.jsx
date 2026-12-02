import React from "react";
import {
  Bug,
  Clock,
  LogOut,
  Plus,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function Navbar({
  user,
  nowMs,
  onOpenAddTask,
  onOpenAddIssue,
  onOpenSessions,
  onLogout,
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#07090f]/80 backdrop-blur-xl">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-950/60">
            <Sparkles className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-white">
                PulseQueue
              </h1>
              <span className="hidden sm:inline-flex items-center rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-indigo-300">
                Workspace
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Urgency queue &amp; client issue tracker
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          {/* Live Clock */}
          <div className="hidden md:flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-2 font-mono text-xs text-slate-300 tabular-nums">
            <Clock className="h-3.5 w-3.5 text-indigo-400" />
            {new Date(nowMs).toLocaleTimeString()}
          </div>

          {/* Add Task Button */}
          <button
            type="button"
            onClick={onOpenAddTask}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white shadow-md shadow-indigo-950/60 hover:brightness-110 transition-all cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Add Task
          </button>

          {/* Add Issue Button */}
          <button
            type="button"
            onClick={onOpenAddIssue}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2 text-xs sm:text-sm font-semibold text-amber-200 hover:bg-amber-500/20 transition-all cursor-pointer"
          >
            <Bug className="h-4 w-4 text-amber-300" />
            Add Issue
          </button>

          {/* Sessions Button */}
          <button
            type="button"
            onClick={onOpenSessions}
            title="Manage active sessions"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900/80 px-3 py-2 text-xs font-medium text-slate-200 hover:border-emerald-500/40 hover:text-emerald-200 transition-all cursor-pointer"
          >
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <span className="hidden sm:inline">Sessions</span>
          </button>

          {/* User Profile & Logout */}
          <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/70 pl-2 pr-1.5 py-1">
            <div
              className={`flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br ${
                user?.avatarColor || "from-indigo-500 to-violet-600"
              } text-[11px] font-bold text-white`}
            >
              {getInitials(user?.name)}
            </div>
            <div className="hidden lg:block text-left pr-1">
              <div className="text-xs font-medium text-white leading-tight">
                {user?.name}
              </div>
              <div className="text-[10px] text-slate-400 leading-tight">
                {user?.email}
              </div>
            </div>
            <button
              type="button"
              onClick={onLogout}
              title="Sign out"
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-400 hover:bg-rose-500/15 hover:text-rose-300 transition-colors cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
