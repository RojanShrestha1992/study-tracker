import { Award, Crown, Medal } from "lucide-react";
import ScholarAvatar from "./ScholarAvatar.jsx";
import { getScholarId } from "../../utils/leaderboardUtils.js";

function PodiumStage({ topThree, currentUserId }) {
  if (!topThree || topThree.length === 0) return null;

  const [first, second, third] = topThree;

  const renderCard = (scholar, rank) => {
    if (!scholar) return null;

    const isCurrent =
      String(getScholarId(scholar)) === String(currentUserId || "");
    const isGold = rank === 1;
    const isSilver = rank === 2;
    const level = scholar.currentLevel || scholar.level || 1;

    return (
      <div
        className={`relative flex flex-1 flex-col items-center rounded-3xl border bg-[#FFFCF7] p-5 text-center shadow-xs transition-all ${
          isGold
            ? "order-1 border-[#FDE68A] bg-gradient-to-b from-[#FFFDF9] to-[#FEF9ED] shadow-md sm:order-2 sm:-translate-y-2"
            : isSilver
              ? "order-2 border-[#E2E8F0] sm:order-1"
              : "order-3 border-[#FFEDD5]"
        } ${isCurrent ? "ring-2 ring-[#D97706]" : ""}`}
      >
        <div
          className={`mb-3 flex items-center gap-1.5 rounded-full border px-3 py-1 font-['JetBrains_Mono'] text-xs font-bold ${
            isGold
              ? "border-[#FDE68A] bg-[#FEF3C7] text-[#D97706]"
              : isSilver
                ? "border-[#CBD5E1] bg-[#F1F5F9] text-[#475569]"
                : "border-[#FFEDD5] bg-[#FFF7ED] text-[#C2410C]"
          }`}
        >
          {isGold ? (
            <Crown className="h-3.5 w-3.5 fill-[#D97706]" aria-hidden="true" />
          ) : isSilver ? (
            <Medal className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Award className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>#{rank}</span>
        </div>

        <div className="relative mb-3">
          <ScholarAvatar
            scholar={scholar}
            className={`h-16 w-16 rounded-full border-2 text-lg sm:h-20 sm:w-20 ${
              isGold
                ? "border-[#FACC15]"
                : isSilver
                  ? "border-[#94A3B8]"
                  : "border-[#EA580C]"
            }`}
          />
          {isCurrent ? (
            <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full bg-[#3B2F2F] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#FFF8F0]">
              YOU
            </span>
          ) : null}
        </div>

        <h4 className="max-w-[120px] truncate text-base font-bold text-[#3B2F2F] sm:max-w-[160px]">
          {scholar.username}
        </h4>
        <span className="mt-0.5 text-xs text-[#3B2F2F]/60">Level {level}</span>

        <div className="mt-4 rounded-xl border border-[#E7DCCF] bg-[#FFF8F0] px-3.5 py-1.5 font-['JetBrains_Mono']">
          <span className="text-base font-bold tabular-nums text-[#3B2F2F]">
            {Number(scholar.totalXP || 0).toLocaleString()}
          </span>
          <span className="ml-1 text-xs font-bold text-[#D97706]">XP</span>
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col items-center justify-center gap-3 pb-2 pt-4 sm:flex-row sm:items-end sm:gap-4">
      {renderCard(second, 2)}
      {renderCard(first, 1)}
      {renderCard(third, 3)}
    </div>
  );
}

export default PodiumStage;
