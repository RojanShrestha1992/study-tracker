import { Crown, Zap } from "lucide-react";

function PersonalStandingStrip({ standing }) {
  if (!standing) return null;

  const { rank, totalScholars, user, personAhead, xpGapToAhead, isFirst } =
    standing;
  const level = user.currentLevel || user.level || 1;

  return (
    <section className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#E7DCCF] bg-[#FFFCF7] p-4 font-['Outfit'] shadow-xs sm:flex-row sm:items-center sm:p-5">
      <div className="flex items-center gap-3.5">
        <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-2xl border border-[#E7DCCF] bg-[#FFF8F0] font-['JetBrains_Mono']">
          <span className="text-[10px] font-bold uppercase leading-none text-[#3B2F2F]/50">
            Rank
          </span>
          <span className="mt-0.5 text-lg font-bold leading-none text-[#D97706]">
            #{rank}
          </span>
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="truncate text-base font-bold text-[#3B2F2F]">
              {user.username}{" "}
              <span className="text-xs font-normal text-[#3B2F2F]/60">
                (You)
              </span>
            </h3>
            <span className="shrink-0 rounded-full border border-[#FDE68A] bg-[#FEF3C7] px-2 py-0.5 font-['JetBrains_Mono'] text-[11px] font-bold text-[#D97706]">
              Lv {level}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-[#3B2F2F]/60">
            Ranked #{rank} out of {totalScholars} scholars on StudyMitra
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3 self-end sm:gap-4 sm:self-center">
        <div className="text-right">
          <span className="block text-[10px] font-bold uppercase text-[#3B2F2F]/50">
            Your Score
          </span>
          <span className="font-['JetBrains_Mono'] text-lg font-bold tabular-nums text-[#3B2F2F]">
            {Number(user.totalXP || 0).toLocaleString()}{" "}
            <span className="text-xs text-[#D97706]">XP</span>
          </span>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-[#E7DCCF] bg-[#FFF8F0] px-3.5 py-2 font-['JetBrains_Mono'] text-xs">
          {isFirst ? (
            <>
              <Crown
                className="h-4 w-4 shrink-0 text-[#FACC15]"
                aria-hidden="true"
              />
              <span className="font-bold text-[#D97706]">
                Holding Rank #1! Keep the lead!
              </span>
            </>
          ) : (
            <>
              <Zap
                className="h-4 w-4 shrink-0 text-[#D97706]"
                aria-hidden="true"
              />
              <span>
                <strong className="text-[#D97706]">
                  {Number(xpGapToAhead || 0).toLocaleString()} XP
                </strong>{" "}
                to pass #{rank - 1} ({personAhead?.username || "the scholar ahead"})
              </span>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

export default PersonalStandingStrip;
