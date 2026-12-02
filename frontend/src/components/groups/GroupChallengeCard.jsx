import { useSyncExternalStore } from "react";
import { Award, Pencil, PlusCircle, Target, Users } from "lucide-react";
import Button from "../ui/Button.jsx";
import InitialAvatar from "../ui/InitialAvatar.jsx";

function subscribeToMinute(callback) {
  const interval = setInterval(callback, 60000);
  return () => clearInterval(interval);
}

function getMinuteSnapshot() {
  return Math.floor(Date.now() / 60000);
}

function getMemberId(entry) {
  return entry?._id || entry?.id;
}

function getMemberForUserId(members, userId) {
  return members.find((member) => {
    const user = member.user;
    return String(user?._id || user) === String(userId);
  });
}

function GroupChallengeCard({
  challenge,
  members,
  canManage,
  onCreateChallenge,
  onEditChallenge,
}) {
  const nowMinute = useSyncExternalStore(
    subscribeToMinute,
    getMinuteSnapshot,
    getMinuteSnapshot,
  )

  if (!challenge) {
    return (
      <section className="rounded-3xl border border-t-4 border-[#E7DCCF] border-t-[#D97706] bg-[#FFFCF7] p-6 shadow-warm">
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FEF3C7] text-[#D97706]">
            <Target size={22} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-bold text-[#3B2F2F]">
              No active group challenge
            </h2>
            <p className="mt-1 text-sm leading-6 text-[#3B2F2F]/75">
              Set a shared weekly goal. Every completed study session adds to
              the group total.
            </p>
            {canManage ? (
              <Button className="mt-4" onClick={onCreateChallenge}>
                <PlusCircle size={16} className="mr-2 inline" aria-hidden="true" />
                Start challenge
              </Button>
            ) : (
              <p className="mt-3 text-xs font-semibold text-[#7C6A5D]">
                Owners and admins can start a challenge.
              </p>
            )}
          </div>
        </div>
      </section>
    );
  }

  const targetMinutes = Number(challenge.targetHours || 0) * 60;
  const currentMinutes = Number(challenge.currentMinutes || 0);
  const progress = targetMinutes
    ? Math.min(100, Math.round((currentMinutes / targetMinutes) * 100))
    : 0;
  const endTimestamp = new Date(challenge.endDate).getTime()
  const daysLeft = Number.isFinite(endTimestamp)
    ? Math.max(0, Math.ceil((endTimestamp - nowMinute * 60000) / 86400000))
    : 0
  const contributors = [...(challenge.contributors || [])]
    .sort(
      (first, second) =>
        Number(second.minutesContributed || 0) -
        Number(first.minutesContributed || 0),
    )
    .slice(0, 5)
    .map((entry) => ({
      ...entry,
      member: getMemberForUserId(members, entry.user),
    }));

  return (
    <section className="rounded-3xl border border-[#E7DCCF] bg-[#FFFCF7] p-6 shadow-warm">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FEF3C7] text-[#D97706]">
            <Target size={22} aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-lg font-bold text-[#3B2F2F]">
              {challenge.title}
            </h2>
            <p className="mt-1 text-sm text-[#7C6A5D]">
              Group challenge · {daysLeft}{" "}
              {daysLeft === 1 ? "day" : "days"} left
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-[#FEF3C7] px-3 py-1 text-xs font-bold text-[#B45309]">
            {Number(challenge.rewardXP || 0).toLocaleString()} XP reward
          </span>
          {canManage && onEditChallenge ? (
            <Button variant="secondary" size="sm" onClick={onEditChallenge}>
              <Pencil size={14} className="mr-1.5 inline" aria-hidden="true" />
              Edit
            </Button>
          ) : null}
        </div>
      </div>

      <div className="mt-6">
        <div className="flex items-baseline justify-between gap-3">
          <p className="font-['JetBrains_Mono'] text-2xl font-bold tabular-nums text-[#3B2F2F]">
            {(currentMinutes / 60).toFixed(1)}h
            <span className="text-sm font-medium text-[#7C6A5D]">
              {" "}
              / {Number(challenge.targetHours)}h
            </span>
          </p>
          <p className="font-['JetBrains_Mono'] text-sm font-bold tabular-nums text-[#B45309]">
            {progress}%
          </p>
        </div>
        <div className="mt-3 h-3 overflow-hidden rounded-full bg-[#E7DCCF]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#D97706] to-[#FACC15] transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {contributors.length ? (
        <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-[#E7DCCF] pt-4">
          <div className="flex -space-x-2">
            {contributors.map((entry) => (
              <InitialAvatar
                key={getMemberId(entry.member) || String(entry.user)}
                avatar={entry.member?.user?.avatar}
                name={entry.member?.user?.name || "Member"}
                size={32}
                className="border-2 border-[#FFFCF7]"
              />
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#7C6A5D]">
            {contributors.slice(0, 3).map((entry) => (
              <span key={`label-${getMemberId(entry.member) || String(entry.user)}`}>
                <span className="font-semibold text-[#3B2F2F]">
                  {entry.member?.user?.name || "Member"}
                </span>{" "}
                <span className="font-['JetBrains_Mono'] tabular-nums">
                  {Math.floor(Number(entry.minutesContributed || 0) / 60)}h
                </span>
              </span>
            ))}
          </div>
        </div>
      ) : (
        <div className="mt-6 flex items-center gap-2 border-t border-[#E7DCCF] pt-4 text-xs text-[#7C6A5D]">
          <Users size={14} aria-hidden="true" />
          Be the first to add study time to this challenge.
        </div>
      )}

      {challenge.isCompleted ? (
        <p className="mt-4 flex items-center gap-2 text-sm font-bold text-[#65A30D]">
          <Award size={16} aria-hidden="true" />
          Challenge complete — XP awarded to every contributor.
        </p>
      ) : null}
    </section>
  );
}

export default GroupChallengeCard;
