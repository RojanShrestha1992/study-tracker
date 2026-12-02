import { useSyncExternalStore } from "react";
import { Pencil, PlusCircle, Target, Trophy } from "lucide-react";

function subscribeToMinute(callback) {
  const interval = setInterval(callback, 60000);
  return () => clearInterval(interval);
}

function getMinuteSnapshot() {
  return Math.floor(Date.now() / 60000);
}

function SidebarChallengeCard({
  challenge,
  canManage = false,
  onCreateChallenge,
  onEditChallenge,
}) {
  const nowMinute = useSyncExternalStore(
    subscribeToMinute,
    getMinuteSnapshot,
    getMinuteSnapshot,
  );

  if (!challenge) {
    return (
      <section className="rounded-2xl border border-[#E7DCCF] bg-[#FFFCF7] p-4 shadow-xs">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#D97706]">
            <Target size={18} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-[#3B2F2F]">Active Challenge</h2>
            <p className="mt-0.5 text-xs text-[#7C6A5D]">No challenge running</p>
          </div>
        </div>
        {canManage ? (
          <button
            type="button"
            onClick={onCreateChallenge}
            className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#D97706] bg-[#FEF3C7] px-3 py-2 text-xs font-bold text-[#B45309] transition hover:bg-[#FDE68A] active:scale-95"
          >
            <PlusCircle size={14} aria-hidden="true" />
            Start challenge
          </button>
        ) : null}
      </section>
    );
  }

  const targetMinutes = Number(challenge.targetHours || 0) * 60;
  const currentMinutes = Number(challenge.currentMinutes || 0);
  const progress = targetMinutes
    ? Math.min(100, Math.round((currentMinutes / targetMinutes) * 100))
    : 0;
  const endTimestamp = new Date(challenge.endDate).getTime();
  const daysLeft = Number.isFinite(endTimestamp)
    ? Math.max(0, Math.ceil((endTimestamp - nowMinute * 60000) / 86400000))
    : 0;

  return (
    <section className="rounded-2xl border border-[#E7DCCF] bg-[#FFFCF7] p-4 shadow-xs">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#D97706]">
            <Target size={18} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold text-[#3B2F2F]">
              {challenge.title}
            </h2>
            <p className="mt-0.5 font-['JetBrains_Mono'] text-[11px] tabular-nums text-[#7C6A5D]">
              {daysLeft} {daysLeft === 1 ? "day" : "days"} left
            </p>
          </div>
        </div>
        {canManage && onEditChallenge ? (
          <button
            type="button"
            onClick={onEditChallenge}
            className="rounded-lg p-1.5 text-[#7C6A5D] transition hover:bg-[#FEF3C7] hover:text-[#B45309] active:scale-95"
            aria-label="Edit challenge"
          >
            <Pencil size={14} aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <div className="mt-4 flex items-baseline justify-between gap-2">
        <p className="font-['JetBrains_Mono'] text-xl font-bold tabular-nums text-[#3B2F2F]">
          {(currentMinutes / 60).toFixed(1)}h
          <span className="text-xs font-medium text-[#7C6A5D]">
            {" "}
            / {Number(challenge.targetHours)}h
          </span>
        </p>
        <p className="font-['JetBrains_Mono'] text-xs font-bold tabular-nums text-[#B45309]">
          {progress}%
        </p>
      </div>

      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[#E7DCCF]">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#D97706] to-[#FACC15] transition-all duration-500"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#7C6A5D]">
          <Trophy size={13} className="text-[#D97706]" aria-hidden="true" />
          Reward
        </span>
        <span className="font-['JetBrains_Mono'] text-xs font-bold tabular-nums text-[#B45309]">
          {Number(challenge.rewardXP || 0).toLocaleString()} XP
        </span>
      </div>
    </section>
  );
}

export default SidebarChallengeCard;
