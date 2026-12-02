import ScholarAvatar from "./ScholarAvatar.jsx";
import { getScholarId } from "../../utils/leaderboardUtils.js";

function LeaderboardRoster({ scholars, currentUserId }) {
  const challengers = scholars.slice(3);

  if (challengers.length === 0) {
    return (
      <div className="rounded-2xl border border-[#E7DCCF] bg-[#FFFCF7] p-6 text-center text-xs text-[#3B2F2F]/60">
        All registered scholars are currently on the podium!
      </div>
    );
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-[#E7DCCF] bg-[#FFFCF7] shadow-xs">
      <div className="flex items-center justify-between border-b border-[#E7DCCF] px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-[#3B2F2F]/50">
        <span>Challengers (Rank 4+)</span>
        <span>Total Score</span>
      </div>

      <div className="divide-y divide-[#E7DCCF]/60 font-['Outfit']">
        {challengers.map((scholar, index) => {
          const rank = scholar.rank || index + 4;
          const isCurrent =
            String(getScholarId(scholar)) === String(currentUserId || "");
          const level = scholar.currentLevel || scholar.level || 1;

          return (
            <div
              key={getScholarId(scholar) || rank}
              className={`flex items-center justify-between gap-3 px-5 py-3.5 transition-colors ${
                isCurrent
                  ? "border-l-4 border-l-[#D97706] bg-[#FEF3C7]/40"
                  : "hover:bg-[#FFF8F0]/50"
              }`}
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <span className="w-6 shrink-0 text-center font-['JetBrains_Mono'] text-xs font-bold tabular-nums text-[#3B2F2F]/50">
                  #{rank}
                </span>

                <ScholarAvatar
                  scholar={scholar}
                  className="h-9 w-9 shrink-0 rounded-full border border-[#E7DCCF] text-xs"
                />

                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-bold text-[#3B2F2F]">
                      {scholar.username}
                    </span>
                    {isCurrent ? (
                      <span className="rounded bg-[#3B2F2F] px-1.5 py-0.5 font-['JetBrains_Mono'] text-[10px] font-bold text-white">
                        YOU
                      </span>
                    ) : null}
                  </div>
                  <span className="text-[11px] text-[#3B2F2F]/50">
                    Level {level}
                  </span>
                </div>
              </div>

              <div className="shrink-0 text-right font-['JetBrains_Mono']">
                <span className="text-sm font-bold tabular-nums text-[#3B2F2F]">
                  {Number(scholar.totalXP || 0).toLocaleString()}
                </span>
                <span className="ml-1 text-xs font-bold text-[#D97706]">
                  XP
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default LeaderboardRoster;
