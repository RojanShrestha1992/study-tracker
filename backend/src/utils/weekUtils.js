const DAY_IN_MS = 24 * 60 * 60 * 1000;

function getWeekStart(value = new Date()) {
  const date = new Date(value);
  const day = date.getUTCDay();
  const daysSinceMonday = day === 0 ? 6 : day - 1;
  return new Date(
    Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate() - daysSinceMonday,
    ),
  );
}

async function resetWeeklyMinutesIfNeeded(group, value = new Date()) {
  const currentWeekStart = getWeekStart(value);
  const storedWeekStart = group?.weekStart ? new Date(group.weekStart) : null;
  if (storedWeekStart && storedWeekStart >= currentWeekStart) {
    return false;
  }

  if (Array.isArray(group?.members)) {
    group.members.forEach((member) => {
      member.weeklyStudyMinutes = 0;
    });
  }
  group.weekStart = currentWeekStart;
  await group.save();
  return true;
}

export { DAY_IN_MS, getWeekStart, resetWeeklyMinutesIfNeeded };
