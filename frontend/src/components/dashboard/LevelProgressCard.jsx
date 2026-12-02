import { Award, TrendingUp } from "lucide-react";
import { getLevelInfo } from "../../utils/leveling.js";

function LevelProgressCard({ user }) {
  const levelInfo = user?.levelInfo || getLevelInfo(user?.totalXP);
  const progress = Math.min(100, Math.max(0, Number(levelInfo.progress || 0)));
  const currentXP = Number(levelInfo.currentLevelXP || 0).toLocaleString();
  const nextXP = Number(levelInfo.nextLevelXP || 0).toLocaleString();
  const xpToNext = Number(levelInfo.xpNeededForNext || 0).toLocaleString();

  return (
    <div className="rounded-2xl border border-[#E7DCCF] bg-[#FFFCF7] p-5 shadow-xs">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#FDE68A] bg-[#FEF3C7]">
            <Award className="h-5 w-5 text-[#D97706]" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#3B2F2F]/50">
              Level Progression
            </p>
            <h2 className="text-lg font-bold text-[#3B2F2F]">
              {levelInfo.title}
            </h2>
          </div>
        </div>

        <span className="rounded-full border border-[#FDE68A] bg-[#FEF3C7] px-2 py-0.5 font-['JetBrains_Mono'] text-xs font-bold tabular-nums text-[#D97706]">
          Lv {levelInfo.level}
        </span>
      </div>

      <div className="mt-4">
        <div className="mb-1.5 flex items-center justify-between font-['JetBrains_Mono'] text-xs tabular-nums text-[#3B2F2F]/70">
          <span>
            {currentXP} / {nextXP} XP
          </span>
          <span className="flex items-center gap-1 text-[#D97706]">
            <TrendingUp className="h-3 w-3" />
            {progress.toFixed(0)}%
          </span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E7DCCF]">
          <div
            className="h-full rounded-full bg-gradient-xp transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="mt-2 font-['JetBrains_Mono'] text-[11px] tabular-nums text-[#3B2F2F]/50">
          {xpToNext} XP to Level {levelInfo.level + 1}
        </p>
      </div>
    </div>
  );
}

export default LevelProgressCard;
