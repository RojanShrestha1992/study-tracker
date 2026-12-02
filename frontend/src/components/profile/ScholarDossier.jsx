import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock3,
  Flame,
  GraduationCap,
  Trophy,
  Zap,
} from "lucide-react";
import BadgeIcon from "../achievements/BadgeIcon.jsx";

function formatFocusTime(minutes) {
  const total = Math.max(0, Number(minutes || 0));

  if (total < 60) return `${Math.round(total)}m`;

  const hours = total / 60;
  return Number.isInteger(hours) ? `${hours}h` : `${hours.toFixed(1)}h`;
}

function formatBadgeDate(value) {
  if (!value) return "Unlocked";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unlocked";

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function Metric({ icon: Icon, label, value, iconClass }) {
  return (
    <div className="rounded-2xl border border-[#E7DCCF] bg-[#FFF8F0] p-4">
      <div
        className={`flex h-9 w-9 items-center justify-center rounded-xl ${iconClass}`}
      >
        <Icon size={17} aria-hidden="true" />
      </div>
      <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-[#7C6A5D]">
        {label}
      </p>
      <p className="mt-1 font-['JetBrains_Mono'] text-2xl font-bold tabular-nums text-[#3B2F2F]">
        {value}
      </p>
    </div>
  );
}

function ScholarDossier({ stats, user, unlockedBadges, totalBadges }) {
  const navigate = useNavigate();
  const visibleBadges = unlockedBadges.slice(0, 4);
  const unlockedCount = unlockedBadges.length;
  const badgeTotal = Math.max(Number(totalBadges || 0), unlockedCount);
  const remainingBadges = Math.max(0, badgeTotal - unlockedCount);

  return (
    <section className="grid gap-4 md:grid-cols-12">
      <div className="flex flex-col rounded-3xl border border-[#E7DCCF] bg-[#FFFCF7] p-6 shadow-warm md:col-span-7">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF1D6] text-[#B45309]">
            <GraduationCap size={19} aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#3B2F2F]">
              Academic Performance
            </h2>
            <p className="text-xs text-[#7C6A5D]">
              The work behind the rank.
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Metric
            icon={Clock3}
            label="Focus Time"
            value={formatFocusTime(stats?.totalStudyTime)}
            iconClass="bg-[#FFF1D6] text-[#B45309]"
          />
          <Metric
            icon={BookOpen}
            label="Sessions"
            value={Number(stats?.totalSessions || 0).toLocaleString()}
            iconClass="bg-[#ECFCCB] text-[#4D7C0F]"
          />
          <Metric
            icon={CheckCircle2}
            label="Tasks Mastered"
            value={Number(stats?.totalTasksCompleted || 0).toLocaleString()}
            iconClass="bg-[#FFEDD5] text-[#C2410C]"
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#FED7AA] bg-[#FFF7ED] px-4 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFEDD5] text-[#C2410C]">
              <Flame size={19} aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#9A3412]">
                Current Streak
              </p>
              <p className="font-['JetBrains_Mono'] text-xl font-bold tabular-nums text-[#3B2F2F]">
                {Number(user?.currentStreak || 0).toLocaleString()}{" "}
                <span className="font-['Outfit'] text-sm font-medium text-[#7C6A5D]">
                  days
                </span>
              </p>
            </div>
          </div>

          <div className="text-right">
            <p className="text-xs font-medium text-[#9A3412]">Personal best</p>
            <p className="font-['JetBrains_Mono'] text-sm font-semibold tabular-nums text-[#3B2F2F]">
              {Number(user?.longestStreak || 0).toLocaleString()} days
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-4 md:col-span-5">
        <div className="rounded-3xl border border-[#E7DCCF] bg-[#FFFCF7] p-6 shadow-warm">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#7C6A5D]">
                Lifetime Score
              </p>
              <p className="mt-1 font-['JetBrains_Mono'] text-4xl font-bold tabular-nums text-[#3B2F2F]">
                {Number(user?.totalXP || 0).toLocaleString()}
              </p>
              <p className="mt-1 text-xs text-[#7C6A5D]">
                All-time XP earned
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FEF9C3] text-[#A16207]">
              <Zap size={21} aria-hidden="true" />
            </div>
          </div>
        </div>

        <div className="flex flex-1 flex-col rounded-3xl border border-[#E7DCCF] bg-[#FFFCF7] p-6 shadow-warm">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF1D6] text-[#B45309]">
                <Trophy size={19} aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-[#3B2F2F]">
                  Trophy Case
                </h2>
                <p className="font-['JetBrains_Mono'] text-xs tabular-nums text-[#7C6A5D]">
                  {unlockedCount} / {badgeTotal} unlocked
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate("/achievements")}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-[#B45309] transition-colors hover:bg-[#FFF1D6] active:scale-95"
            >
              View all
              <ArrowRight size={13} aria-hidden="true" />
            </button>
          </div>

          {visibleBadges.length === 0 ? (
            <div className="mt-5 flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-[#E7DCCF] bg-[#FFF8F0] px-4 py-6 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FFF1D6] text-[#D97706]">
                <Trophy size={22} aria-hidden="true" />
              </div>
              <p className="mt-3 text-sm font-semibold text-[#3B2F2F]">
                No badges unlocked yet
              </p>
              <p className="mt-1 text-xs leading-5 text-[#7C6A5D]">
                Complete your first study session to start your collection.
              </p>
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-2 gap-2">
              {visibleBadges.map((badge) => (
                <div
                  key={badge.id}
                  className="min-w-0 rounded-xl border border-[#E7DCCF] bg-[#FFF8F0] p-3"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-badge text-white shadow-warm">
                    <BadgeIcon
                      name={badge.icon}
                      size={16}
                      className="text-white"
                    />
                  </div>
                  <p
                    className="mt-2 truncate text-sm font-semibold text-[#3B2F2F]"
                    title={badge.title}
                  >
                    {badge.title}
                  </p>
                  <p className="mt-0.5 truncate font-['JetBrains_Mono'] text-[11px] tabular-nums text-[#7C6A5D]">
                    {formatBadgeDate(badge.unlockedAt)}
                  </p>
                </div>
              ))}
            </div>
          )}

          <p className="mt-auto pt-4 text-xs leading-5 text-[#7C6A5D]">
            {badgeTotal === 0
              ? "Badges will appear here as you study."
              : remainingBadges > 0
                ? `${remainingBadges} badge${remainingBadges === 1 ? "" : "s"} still waiting to be discovered.`
                : "Every badge in the collection is unlocked."}
          </p>
        </div>
      </div>
    </section>
  );
}

export default ScholarDossier;
