import { CheckCircle2, Lock } from "lucide-react";
import BadgeIcon from "./BadgeIcon.jsx";
import { timeAgo } from "../../utils/formatDate.js";
import {
  formatBadgeProgress,
  getBadgePercent,
} from "../../utils/achievementUtils.js";

function BadgeCard({ badge, onClick }) {
  const percent = getBadgePercent(badge.currentValue, badge.targetValue);

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${badge.title}: ${badge.isUnlocked ? "unlocked" : `${percent}% complete`}`}
      className={`relative flex h-full w-full flex-col items-center overflow-hidden rounded-2xl p-5 text-center transition-all active:scale-95 ${
        badge.isUnlocked
          ? "border border-[#FDE68A] bg-[#FFFCF7] shadow-xs hover:shadow-md"
          : "border border-[#E7DCCF] bg-[#FFFCF7] shadow-xs hover:border-[#D97706]/40"
      }`}
    >
      {badge.isUnlocked ? (
        <>
          <span className="absolute right-3 top-3 flex h-6 w-6 items-center justify-center rounded-full border border-[#FDE68A] bg-[#FEF3C7] text-[#D97706]">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          </span>

          <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#D97706] bg-[#FEF3C7] text-[#D97706] shadow-xs">
            <BadgeIcon name={badge.icon} size={26} />
          </div>

          <h3 className="mt-3 text-sm font-bold text-[#3B2F2F]">
            {badge.title}
          </h3>
          <p className="mt-1 line-clamp-2 text-xs text-[#3B2F2F]/60">
            {badge.description}
          </p>

          <span className="mt-3 rounded-full border border-[#BBF7D0] bg-[#DCFCE7] px-2.5 py-0.5 font-['JetBrains_Mono'] text-[11px] font-semibold text-[#65A30D]">
            {badge.unlockedAt
              ? `Unlocked ${timeAgo(badge.unlockedAt)}`
              : "Unlocked"}
          </span>
        </>
      ) : (
        <>
          <div className="relative flex h-14 w-14 items-center justify-center rounded-full border border-[#E7DCCF] bg-[#FFF8F0] text-[#3B2F2F]/30">
            <BadgeIcon name={badge.icon} size={26} />
            <span className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full border border-[#E7DCCF] bg-[#FFFCF7] p-0.5 text-[#3B2F2F]/50">
              <Lock className="h-3 w-3" aria-hidden="true" />
            </span>
          </div>

          <h3 className="mt-3 text-sm font-bold text-[#3B2F2F]/80">
            {badge.title}
          </h3>
          <p className="mt-1 line-clamp-2 text-xs text-[#3B2F2F]/50">
            {badge.description}
          </p>

          <div className="mt-auto w-full pt-3">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E7DCCF]/50">
              <div
                className="h-full rounded-full bg-[#D97706] transition-all duration-500"
                style={{ width: `${percent}%` }}
              />
            </div>
            <p className="mt-1.5 font-['JetBrains_Mono'] text-[11px] font-bold tabular-nums text-[#3B2F2F]/60">
              {formatBadgeProgress(
                badge.key,
                badge.currentValue,
                badge.targetValue,
              )}
            </p>
          </div>
        </>
      )}
    </button>
  );
}

export default BadgeCard;
