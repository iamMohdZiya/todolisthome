import React, { useState } from "react";
import {
  Activity,
  ArrowRight,
  Clock,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  User,
} from "lucide-react";
import { useAuth } from "../context/useAuth";

export default function AuthScreen() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (mode === "register" && name.trim().length < 2) {
      setError("Please enter your full name (at least 2 characters).");
      return;
    }
    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setSubmitting(true);
    try {
      if (mode === "login") {
        await login({ email: email.trim(), password });
      } else {
        await register({ name: name.trim(), email: email.trim(), password });
      }
    } catch (err) {
      setError(err.message || "Authentication failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pq-backdrop min-h-screen flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-10 items-center pq-animate-in">
        {/* Left: Brand & Value Props */}
        <div className="lg:col-span-6 space-y-6 text-left px-1">
          <div className="inline-flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600">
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
            <span className="text-sm font-semibold tracking-tight text-white">
              Cadence
            </span>
            <span className="rounded-md border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 text-[11px] font-medium text-zinc-400">
              Operations Workspace
            </span>
          </div>

          <div className="space-y-3">
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-white leading-[1.15]">
              Focused task timers &amp; team execution tracking.
            </h1>
            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed max-w-lg">
              Manage time-boxed deliverables, delegate work with live progress
              visibility, and escalate client issues from one structured workspace.
            </p>
          </div>

          <div className="space-y-2.5 pt-1">
            <div className="pq-glass rounded-xl p-3.5 flex items-start gap-3">
              <div className="rounded-lg bg-sky-500/10 border border-sky-500/20 p-2 text-sky-400 shrink-0">
                <Clock className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-medium text-zinc-100">
                  Real-Time Deadline Queue
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Tasks prioritize automatically by pin status and remaining time.
                </p>
              </div>
            </div>

            <div className="pq-glass rounded-xl p-3.5 flex items-start gap-3">
              <div className="rounded-lg bg-indigo-500/10 border border-indigo-500/20 p-2 text-indigo-400 shrink-0">
                <Activity className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-medium text-zinc-100">
                  Delegated Progress Visibility
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Assign tasks to teammates and monitor completion percentages and status notes.
                </p>
              </div>
            </div>

            <div className="pq-glass rounded-xl p-3.5 flex items-start gap-3">
              <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/20 p-2 text-emerald-400 shrink-0">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-medium text-zinc-100">
                  Device &amp; Session Governance
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Inspect active sessions and revoke access from any device in one click.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Auth Card */}
        <div className="lg:col-span-6">
          <div className="pq-glass-elevated rounded-2xl p-6 sm:p-7">
            <div className="grid grid-cols-2 rounded-lg bg-[#0c0c10] p-1 border border-white/[0.08] mb-6">
              <button
                type="button"
                onClick={() => switchMode("login")}
                className={`rounded-md py-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                  mode === "login"
                    ? "bg-indigo-600 text-white"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => switchMode("register")}
                className={`rounded-md py-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                  mode === "register"
                    ? "bg-indigo-600 text-white"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                Create Account
              </button>
            </div>

            <div className="mb-5">
              <h2 className="text-lg font-semibold text-white">
                {mode === "login" ? "Welcome back" : "Create your account"}
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                {mode === "login"
                  ? "Sign in with your workspace credentials."
                  : "Get started with your private task and issue queue."}
              </p>
            </div>

            {error && (
              <div className="mb-4 rounded-lg border border-rose-500/35 bg-rose-950/50 px-3.5 py-2.5 text-xs font-medium text-rose-200">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "register" && (
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-zinc-300">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Alex Mercer"
                      required
                      className="w-full rounded-lg border border-white/[0.1] bg-[#0c0c10] pl-9 pr-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-zinc-300">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    required
                    className="w-full rounded-lg border border-white/[0.1] bg-[#0c0c10] pl-9 pr-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-zinc-300">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      mode === "register"
                        ? "Minimum 6 characters"
                        : "Enter your password"
                    }
                    required
                    className="w-full rounded-lg border border-white/[0.1] bg-[#0c0c10] pl-9 pr-10 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-200 p-1 cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full mt-1 inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-60 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                {submitting ? (
                  <>
                    <span className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                    {mode === "login" ? "Signing in..." : "Creating account..."}
                  </>
                ) : (
                  <>
                    {mode === "login" ? "Sign In" : "Create Account"}
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            <p className="mt-5 text-center text-[11px] text-zinc-500">
              Private workspace &bull; Encrypted authentication &amp; session control
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
