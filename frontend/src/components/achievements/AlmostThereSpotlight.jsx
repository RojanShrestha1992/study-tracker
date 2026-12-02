import { Sparkles } from "lucide-react";
import BadgeIcon from "./BadgeIcon.jsx";
import {
  formatBadgeProgress,
  getBadgePercent,
} from "../../utils/achievementUtils.js";

function AlmostThereSpotlight({ badges, onSelect }) {
  if (badges.length === 0) return null;

  return (
    <section className="rounded-2xl border border-[#E7DCCF] bg-[#FFFCF7] p-5 shadow-xs">
      <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#D97706]">
        <Sparkles className="h-4 w-4" aria-hidden="true" />
        <span>Closest to Unlocking</span>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {badges.map((badge) => {
          const percent = getBadgePercent(
            badge.currentValue,
            badge.targetValue,
          );

          return (
            <button
              key={badge.id}
              type="button"
              onClick={() => onSelect?.(badge)}
              className="flex items-center gap-4 rounded-xl border border-[#E7DCCF] bg-[#FFF8F0] p-3.5 text-left transition-all hover:border-[#D97706]/40 active:scale-95"
            >
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#FDE68A] bg-[#FEF3C7] text-[#D97706]">
                <BadgeIcon name={badge.icon} size={24} />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="truncate text-sm font-bold text-[#3B2F2F]">
                    {badge.title}
                  </h4>
                  <span className="font-['JetBrains_Mono'] text-xs font-bold tabular-nums text-[#D97706]">
                    {percent}%
                  </span>
                </div>
                <p className="mt-0.5 truncate text-xs text-[#3B2F2F]/60">
                  {badge.description}
                </p>

                <div className="mt-2 flex items-center gap-2">
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#E7DCCF]/50">
                    <div
                      className="h-full rounded-full bg-[#D97706] transition-all duration-500"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                  <span className="shrink-0 font-['JetBrains_Mono'] text-[11px] font-bold tabular-nums text-[#3B2F2F]/70">
                    {formatBadgeProgress(
                      badge.key,
                      badge.currentValue,
                      badge.targetValue,
                    )}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export default AlmostThereSpotlight;
