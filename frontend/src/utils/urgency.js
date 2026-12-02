export function getUrgencyMeta(task, nowMs) {
  const deadlineMs = new Date(task.deadline).getTime();
  const createdMs = new Date(task.createdAt || Date.now() - task.durationMinutes * 60000).getTime();

  const totalSpan = Math.max(deadlineMs - createdMs, 60 * 1000);
  const remainingMs = deadlineMs - nowMs;

  // 0 = fresh task, 1 = at or past deadline
  const elapsedRatio = 1 - remainingMs / totalSpan;
  const urgency = Math.max(0, Math.min(1, elapsedRatio));

  const isOverdue = remainingMs <= 0;
  const isCritical = !isOverdue && (remainingMs <= 10 * 60 * 1000 || urgency >= 0.8);
  const isWarning = !isOverdue && !isCritical && (remainingMs <= 30 * 60 * 1000 || urgency >= 0.5);

  let cardClasses =
    "bg-slate-900/90 border-sky-500/40 hover:border-sky-400/70";
  let badgeClasses = "bg-sky-500/15 text-sky-300 border-sky-500/30";
  let barClasses = "bg-sky-400";
  let label = "On Track";

  if (isOverdue) {
    cardClasses =
      "bg-red-950/90 border-red-500 ring-2 ring-red-500/40 animate-pulse";
    badgeClasses = "bg-red-500/25 text-red-200 border-red-400/50";
    barClasses = "bg-red-500";
    label = "Overdue";
  } else if (isCritical) {
    cardClasses =
      "bg-red-900/65 border-red-500/80 shadow-lg shadow-red-950/50";
    badgeClasses = "bg-red-500/20 text-red-300 border-red-500/40";
    barClasses = "bg-red-500";
    label = "Critical";
  } else if (isWarning) {
    cardClasses =
      "bg-amber-950/55 border-amber-500/60";
    badgeClasses = "bg-amber-500/20 text-amber-300 border-amber-500/40";
    barClasses = "bg-amber-400";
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