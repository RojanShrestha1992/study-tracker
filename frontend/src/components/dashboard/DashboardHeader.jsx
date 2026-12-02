import { Play, Flame, Sparkles, Clock } from "lucide-react";
import { useNavigate } from "react-router-dom";

function MetricPill({ icon: Icon, label, value, iconClassName }) {
  return (
    <div className="flex items-center gap-1.5 rounded-xl border border-[#E7DCCF] bg-[#FFF8F0] px-3 py-2">
      <Icon className={`h-4 w-4 ${iconClassName}`} />
      <div>
        <span className="block text-[10px] font-bold uppercase leading-none text-[#3B2F2F]/50">
          {label}
        </span>
        <span className="font-['JetBrains_Mono'] text-xs font-bold tabular-nums text-[#3B2F2F]">
          {value}
        </span>
      </div>
    </div>
  );
}

function DashboardHeader({ user, greetingText = "Good morning", subtitle }) {
  const navigate = useNavigate();
  const level = user?.currentLevel ?? user?.levelInfo?.level ?? 1;

  return (
    <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#E7DCCF] bg-[#FFFCF7] p-5 font-['Outfit'] shadow-xs md:flex-row md:items-center">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold text-[#3B2F2F]">
            {greetingText}, {user?.username || user?.name || "Student"}!
          </h1>
          <span className="rounded-full border border-[#FDE68A] bg-[#FEF3C7] px-2 py-0.5 font-['JetBrains_Mono'] text-xs font-bold tabular-nums text-[#D97706]">
            Lv {level}
          </span>
        </div>
        <p className="mt-0.5 text-xs text-[#3B2F2F]/60">
          {subtitle || "Keep your focus steady today to protect your streak."}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
        <MetricPill
          icon={Flame}
          label="Streak"
          value={`${user?.currentStreak ?? 0} days`}
          iconClassName="text-[#F97316]"
        />
        <MetricPill
          icon={Sparkles}
          label="Total XP"
          value={Number(user?.totalXP ?? 0).toLocaleString()}
          iconClassName="text-[#D97706]"
        />
        <MetricPill
          icon={Clock}
          label="Today"
          value={`${user?.todayStudyMinutes ?? 0}m`}
          iconClassName="text-[#65A30D]"
        />

        <button
          type="button"
          onClick={() => navigate("/timer")}
          className="ml-1 flex items-center gap-2 rounded-xl bg-[#D97706] px-4 py-2.5 text-xs font-bold text-white transition-all shadow-xs hover:bg-[#B45309] active:scale-95"
        >
          <Play className="h-3.5 w-3.5 fill-white" />
          <span>Start Focus</span>
        </button>
      </div>
    </div>
  );
}

export default DashboardHeader;
