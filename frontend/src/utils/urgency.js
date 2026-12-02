export function getUrgencyMeta(task, nowMs) {
  if (task.status === "completed") {
    return {
      remainingMs: 0,
      urgency: 1,
      isOverdue: false,
      isCritical: false,
      isWarning: false,
      cardClasses:
        "bg-slate-900/55 border-emerald-500/25 hover:border-emerald-500/40 opacity-85",
      badgeClasses:
        "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
      barClasses: "bg-emerald-500",
      label: "Completed",
    };
  }

  const deadlineMs = new Date(task.deadline).getTime();
  const createdMs = new Date(
    task.createdAt || Date.now() - task.durationMinutes * 60000
  ).getTime();

  const totalSpan = Math.max(deadlineMs - createdMs, 60 * 1000);
  const remainingMs = deadlineMs - nowMs;

  const elapsedRatio = 1 - remainingMs / totalSpan;
  const urgency = Math.max(0, Math.min(1, elapsedRatio));

  const isOverdue = remainingMs <= 0;
  const isCritical =
    !isOverdue && (remainingMs <= 10 * 60 * 1000 || urgency >= 0.8);
  const isWarning =
    !isOverdue &&
    !isCritical &&
    (remainingMs <= 30 * 60 * 1000 || urgency >= 0.5);

  let cardClasses =
    "bg-slate-900/75 border-slate-800 hover:border-indigo-400/50";
  let badgeClasses = "bg-sky-500/15 text-sky-300 border-sky-500/30";
  let barClasses = "bg-gradient-to-r from-sky-400 to-indigo-400";
  let label = "On Track";

  if (isOverdue) {
    cardClasses =
      "bg-rose-950/65 border-rose-500/75 ring-1 ring-rose-500/40 shadow-lg shadow-rose-950/40";
    badgeClasses = "bg-rose-500/25 text-rose-200 border-rose-400/50";
    barClasses = "bg-gradient-to-r from-rose-500 to-red-400";
    label = "Overdue";
  } else if (isCritical) {
    cardClasses =
      "bg-rose-950/40 border-rose-500/55 shadow-lg shadow-rose-950/30";
    badgeClasses = "bg-rose-500/20 text-rose-300 border-rose-500/40";
    barClasses = "bg-gradient-to-r from-orange-500 to-rose-500";
    label = "Critical";
  } else if (isWarning) {
    cardClasses = "bg-amber-950/35 border-amber-500/45";
    badgeClasses = "bg-amber-500/20 text-amber-300 border-amber-500/40";
    barClasses = "bg-gradient-to-r from-amber-400 to-orange-400";
    label = "Heating Up";
  }

  return {
    remainingMs,
    urgency,
    isOverdue,
    isCritical,
    isWarning,
    cardClasses,
    badgeClasses,
    barClasses,
    label,
  };
}

export function formatCountdown(remainingMs) {
  const absSec = Math.floor(Math.abs(remainingMs) / 1000);
  const hours = Math.floor(absSec / 3600);
  const minutes = Math.floor((absSec % 3600) / 60);
  const seconds = absSec % 60;

  const pad = (n) => String(n).padStart(2, "0");
  const prefix = remainingMs < 0 ? "-" : "";

  if (hours > 0) {
    return `${prefix}${hours}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${prefix}${pad(minutes)}:${pad(seconds)}`;
}
