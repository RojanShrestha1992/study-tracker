export const getScholarId = (scholar) =>
  scholar?._id || scholar?.id || scholar?.userId || null;

export const computeUserStanding = (
  scholars,
  currentUserId,
  totalScholars = scholars?.length || 0,
) => {
  if (!scholars || scholars.length === 0 || !currentUserId) return null;

  const normalizedCurrentId = String(currentUserId);
  const userIndex = scholars.findIndex(
    (scholar) => String(getScholarId(scholar)) === normalizedCurrentId,
  );

  if (userIndex === -1) return null;

  const user = scholars[userIndex];
  const rank = userIndex + 1;
  const personAhead = userIndex > 0 ? scholars[userIndex - 1] : null;
  const xpGapToAhead = personAhead
    ? Number(personAhead.totalXP || 0) - Number(user.totalXP || 0)
    : 0;

  return {
    rank,
    totalScholars,
    user,
    personAhead,
    xpGapToAhead,
    isFirst: rank === 1,
  };
};
