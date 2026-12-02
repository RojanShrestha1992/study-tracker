export const formatBadgeProgress = (badgeKey, currentVal, targetVal) => {
  const key = String(badgeKey || "");
  const current = Math.max(0, Number(currentVal) || 0);
  const target = Math.max(0, Number(targetVal) || 0);

  if (key.startsWith("study_time_") || key.startsWith("time_")) {
    const currentHours = Number((current / 60).toFixed(1));
    const targetHours = Math.round(target / 60);

    if (current < 60) {
      return `${Math.round(current)}m / ${targetHours}h`;
    }

    return `${currentHours}h / ${targetHours}h`;
  }

  if (key.startsWith("streak_")) {
    return `${current} / ${target} days`;
  }

  return `${current} / ${target}`;
};

export const getBadgePercent = (current, target) => {
  if (!target || target === 0) return 0;
  return Math.min(100, Math.round((current / target) * 100));
};

export const sortBadgesByTier = (badges) => {
  return [...badges].sort(
    (first, second) => (first.targetValue || 0) - (second.targetValue || 0),
  );
};

export const normalizeBadge = (badgeData) => {
  const badge = badgeData?.badge || {};
  const progress = badgeData?.progress || {};
  const currentValue = Number(progress.current) || 0;
  const targetValue = Number(progress.target) || 0;

  return {
    id: badge.key || badge._id || badge.name,
    key: badge.key || "",
    title: badge.name || "Badge",
    description: badge.description || "",
    icon: badge.icon || "",
    category: badge.category || "special",
    isUnlocked: Boolean(badgeData?.unlocked),
    unlockedAt: badgeData?.unlockedAt || null,
    currentValue,
    targetValue,
    percent: getBadgePercent(currentValue, targetValue),
  };
};
