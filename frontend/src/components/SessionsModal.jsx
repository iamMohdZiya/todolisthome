import React, { useEffect, useState } from "react";
import { Laptop, LogOut, ShieldCheck, Trash2, X } from "lucide-react";
import { authApi } from "../api";
import { useAuth } from "../context/useAuth";

function formatDeviceLabel(ua = "") {
  if (!ua) return "Unknown Device";
  let browser = "Browser";
  if (ua.includes("Edg/")) browser = "Microsoft Edge";
  else if (ua.includes("Chrome/")) browser = "Google Chrome";
  else if (ua.includes("Firefox/")) browser = "Firefox";
  else if (ua.includes("Safari/")) browser = "Safari";
  else if (ua.includes("PowerShell") || ua.includes("curl") || ua.includes("node")) {
    return "API / CLI Session";
  }

  let os = "Device";
  if (ua.includes("Windows")) os = "Windows";
  else if (ua.includes("Mac OS")) os = "macOS";
  else if (ua.includes("Linux")) os = "Linux";
  else if (ua.includes("Android")) os = "Android";
  else if (ua.includes("iPhone") || ua.includes("iPad")) os = "iOS";

  return `${browser} on ${os}`;
}

export default function SessionsModal({ isOpen, onClose }) {
  const { resetAuth } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    let active = true;

    Promise.resolve().then(() => {
      if (!active) return;
      setLoading(true);
      setError("");
      authApi
        .sessions()
        .then((res) => {
          if (active) setSessions(res.sessions || []);
        })
        .catch((err) => {
          if (active) setError(err.message || "Failed to load active sessions");
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    });

    return () => {
      active = false;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleRevoke = async (sessionId) => {
    try {
      const res = await authApi.revokeSession(sessionId);
      if (res.revokedCurrent) {
        onClose();
        resetAuth();
        return;
      }
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRevokeOthers = async () => {
    try {
      await authApi.revokeOtherSessions();
      setSessions((prev) => prev.filter((s) => s.isCurrent));
    } catch (err) {
      setError(err.message);
    }
  };

  const otherSessionsCount = sessions.filter((s) => !s.isCurrent).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="pq-glass-elevated w-full max-w-xl rounded-3xl p-6 pq-animate-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 mb-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/30 p-2.5 text-emerald-300">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">Active Sessions</h2>
              <p className="text-xs text-slate-400">
                Every login creates a server-verified JWT session. Revoke access anytime.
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

        {error && (
          <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-950/60 px-3.5 py-2.5 text-xs text-rose-200">
            {error}
          </div>
        )}

        <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
          {loading ? (
            <div className="py-10 text-center text-xs text-slate-400">
              Loading active sessions...
            </div>
          ) : sessions.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500">
              No active sessions found.
            </div>
          ) : (
            sessions.map((session) => (
              <div
                key={session.id}
                className={`rounded-2xl border p-3.5 flex items-center justify-between gap-3 ${
                  session.isCurrent
                    ? "border-emerald-500/40 bg-emerald-950/20"
                    : "border-slate-800 bg-slate-950/70"
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="rounded-xl bg-slate-800/80 p-2 text-slate-300 shrink-0">
                    <Laptop className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-white truncate">
                        {formatDeviceLabel(session.userAgent)}
                      </span>
                      {session.isCurrent && (
                        <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                          Current Session
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Last active: {new Date(session.lastActiveAt).toLocaleString()}
                      {session.ipAddress ? ` • ${session.ipAddress}` : ""}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleRevoke(session.id)}
                  className="inline-flex items-center gap-1 rounded-xl border border-rose-900/60 bg-rose-950/40 px-2.5 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-900/50 shrink-0 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {session.isCurrent ? "Sign Out" : "Revoke"}
                </button>
              </div>
            ))
          )}
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-slate-800 pt-4">
          <span className="text-xs text-slate-500">
            {sessions.length} active {sessions.length === 1 ? "session" : "sessions"}
          </span>
          <div className="flex items-center gap-2">
            {otherSessionsCount > 0 && (
              <button
                type="button"
                onClick={handleRevokeOthers}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-200 hover:bg-rose-500/20 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out Other Devices
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
