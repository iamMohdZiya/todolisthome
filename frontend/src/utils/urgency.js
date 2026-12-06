export function getUrgencyMeta(task, nowMs) {
  if (task.status === "completed") {
    return {
      remainingMs: 0,
      urgency: 1,
      isOverdue: false,
      isCritical: false,
      isWarning: false,
      cardClasses:
        "bg-[#121216] border-white/[0.06] border-l-2 border-l-emerald-500/60 opacity-75 hover:opacity-95",
      badgeClasses:
        "bg-emerald-500/10 text-emerald-400 border-emerald-500/25",
      dotClasses: "bg-emerald-400",
      barClasses: "bg-emerald-500/75",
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
    "bg-[#141419] border-white/[0.08] border-l-2 border-l-sky-500/70 hover:border-white/[0.15]";
  let badgeClasses = "bg-sky-500/10 text-sky-300 border-sky-500/25";
  let dotClasses = "bg-sky-400";
  let barClasses = "bg-sky-400/80";
  let label = "On Track";

  if (isOverdue) {
    cardClasses =
      "bg-[#161317] border-rose-500/30 border-l-2 border-l-rose-500 hover:border-rose-500/45";
    badgeClasses = "bg-rose-500/15 text-rose-300 border-rose-500/30";
    dotClasses = "bg-rose-400";
    barClasses = "bg-rose-500";
    label = "Overdue";
  } else if (isCritical) {
    cardClasses =
      "bg-[#161316] border-orange-500/25 border-l-2 border-l-orange-500 hover:border-orange-500/40";
    badgeClasses = "bg-orange-500/15 text-orange-300 border-orange-500/30";
    dotClasses = "bg-orange-400";
    barClasses = "bg-orange-500";
    label = "Critical";
  } else if (isWarning) {
    cardClasses =
      "bg-[#151417] border-amber-500/20 border-l-2 border-l-amber-400/80 hover:border-amber-500/35";
    badgeClasses = "bg-amber-500/10 text-amber-300 border-amber-500/25";
    dotClasses = "bg-amber-400";
    barClasses = "bg-amber-400";
    label = "Due Soon";
  }

  return {
    remainingMs,
    urgency,
    isOverdue,
    isCritical,
    isWarning,
    cardClasses,
    badgeClasses,
    dotClasses,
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
