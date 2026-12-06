import React from "react";
import { Bug, Clock, LogOut, Plus, ShieldCheck } from "lucide-react";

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
  const nowDate = new Date(nowMs);

  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#09090b]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 py-2.5">
        {/* Brand */}
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 shadow-sm shadow-indigo-950/50">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-4 w-4 text-white"
              aria-hidden="true"
            >
              <circle
                cx="12"
                cy="12"
                r="8.5"
                stroke="currentColor"
                strokeWidth="2"
                strokeDasharray="40 14"
                strokeLinecap="round"
              />
              <path
                d="M12 7.5V12L15 14"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div className="flex items-baseline gap-2">
            <h1 className="text-sm sm:text-base font-semibold tracking-tight text-white">
              Cadence
            </h1>
            <span className="hidden sm:inline text-xs text-zinc-500">
              / Task &amp; Issue Operations
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Live Date & Clock */}
          <div className="hidden lg:flex items-center gap-2 rounded-lg border border-white/[0.08] bg-[#111115] px-2.5 py-1.5 font-mono text-[11px] text-zinc-300 tabular-nums">
            <Clock className="h-3.5 w-3.5 text-zinc-400" />
            <span className="text-zinc-500">
              {nowDate.toLocaleDateString(undefined, {
                month: "short",
                day: "numeric",
              })}
            </span>
            <span className="text-zinc-600">&bull;</span>
            <span>{nowDate.toLocaleTimeString()}</span>
          </div>

          <button
            type="button"
            onClick={onOpenAddTask}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500 transition-colors cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Task</span>
            <kbd className="hidden md:inline-block rounded bg-indigo-500/60 px-1 py-0.2 font-mono text-[10px] text-indigo-100">
              N
            </kbd>
          </button>

          <button
            type="button"
            onClick={onOpenAddIssue}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/[0.07] transition-colors cursor-pointer"
          >
            <Bug className="h-3.5 w-3.5 text-amber-400" />
            <span>Log Issue</span>
          </button>

          <button
            type="button"
            onClick={onOpenSessions}
            title="Manage active sessions"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#111115] px-2.5 py-1.5 text-xs font-medium text-zinc-300 hover:border-white/[0.16] hover:text-white transition-colors cursor-pointer"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            <span className="hidden sm:inline">Sessions</span>
          </button>

          <div className="h-5 w-px bg-white/[0.08] hidden sm:block" />

          {/* User Profile & Logout */}
          <div className="flex items-center gap-2 rounded-lg border border-white/[0.08] bg-[#111115] pl-1.5 pr-1 py-1">
            <div
              className={`flex h-6 w-6 items-center justify-center rounded-md bg-gradient-to-br ${
                user?.avatarColor || "from-indigo-500 to-violet-600"
              } text-[10px] font-semibold text-white`}
            >
              {getInitials(user?.name)}
            </div>
            <div className="hidden xl:block text-left pr-1">
              <div className="text-xs font-medium text-zinc-100 leading-tight">
                {user?.name}
              </div>
              <div className="text-[10px] text-zinc-500 leading-tight">
                {user?.email}
              </div>
            </div>
            <button
              type="button"
              onClick={onLogout}
              title="Sign out"
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-zinc-400 hover:bg-rose-500/10 hover:text-rose-300 transition-colors cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
