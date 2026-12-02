import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  CheckSquare,
  Clock3,
  Flame,
  LayoutGrid,
  Sparkles,
  Star,
  Trophy,
} from "lucide-react";
import api from "../utils/api.js";
import useToastStore from "../stores/toastStore.js";
import BadgeCard from "../components/achievements/BadgeCard.jsx";
import BadgeDetailModal from "../components/achievements/BadgeDetailModal.jsx";
import AlmostThereSpotlight from "../components/achievements/AlmostThereSpotlight.jsx";
import { SkeletonGroup } from "../components/ui/SkeletonLoader.jsx";
import {
  normalizeBadge,
  sortBadgesByTier,
} from "../utils/achievementUtils.js";

const CATEGORIES = [
  { id: "all", label: "All", icon: LayoutGrid },
  { id: "streak", label: "Streaks", icon: Flame },
  { id: "session", label: "Sessions", icon: Clock3 },
  { id: "time", label: "Study Time", icon: BookOpen },
  { id: "task", label: "Tasks", icon: CheckSquare },
  { id: "special", label: "Special", icon: Star },
];

function Achievements() {
  const addToast = useToastStore((state) => state.addToast);
  const [badges, setBadges] = useState([]);
  const [activeCategory, setActiveCategory] = useState("all");
  const [showUnlockedOnly, setShowUnlockedOnly] = useState(false);
  const [selectedBadge, setSelectedBadge] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadBadges() {
      try {
        setLoading(true);
        const { data } = await api.get("/api/badges/me");

        if (active) {
          setBadges(Array.isArray(data?.badges) ? data.badges : []);
        }
      } catch (error) {
        addToast(
          error.response?.data?.message || "Unable to load badges",
          "error",
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadBadges();

    return () => {
      active = false;
    };
  }, [addToast]);

  const normalizedBadges = useMemo(
    () => badges.map(normalizeBadge),
    [badges],
  );

  const unlockedCount = useMemo(
    () => normalizedBadges.filter((badge) => badge.isUnlocked).length,
    [normalizedBadges],
  );
  const totalBadges = normalizedBadges.length;
  const overallPercent =
    totalBadges > 0 ? Math.round((unlockedCount / totalBadges) * 100) : 0;

  const categoryCounts = useMemo(() => {
    const counts = { all: normalizedBadges.length };

    for (const category of CATEGORIES) {
      if (category.id === "all") continue;
      counts[category.id] = normalizedBadges.filter(
        (badge) => badge.category === category.id,
      ).length;
    }

    return counts;
  }, [normalizedBadges]);

  const almostThereBadges = useMemo(
    () =>
      normalizedBadges
        .filter((badge) => !badge.isUnlocked && badge.percent > 0)
        .sort(
          (first, second) =>
            second.percent - first.percent ||
            first.targetValue - second.targetValue,
        )
        .slice(0, 2),
    [normalizedBadges],
  );

  const filteredBadges = useMemo(() => {
    const byCategory =
      activeCategory === "all"
        ? normalizedBadges
        : normalizedBadges.filter(
            (badge) => badge.category === activeCategory,
          );
    const byUnlock = showUnlockedOnly
      ? byCategory.filter((badge) => badge.isUnlocked)
      : byCategory;

    return sortBadgesByTier(byUnlock);
  }, [activeCategory, normalizedBadges, showUnlockedOnly]);

  return (
    <div className="mx-auto max-w-6xl space-y-5 font-['Outfit'] text-[#3B2F2F]">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E7DCCF] bg-[#FFFCF7] p-5 shadow-xs sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#D97706]">
            <Trophy className="h-4 w-4" aria-hidden="true" />
            <span>Milestones</span>
          </div>
          <h1 className="mt-0.5 text-2xl font-bold text-[#3B2F2F]">
            Achievements
          </h1>
          <p className="mt-0.5 text-xs text-[#3B2F2F]/60">
            Unlock badges by hitting daily study consistency targets.
          </p>
        </div>

        <div className="flex items-center gap-4 rounded-xl border border-[#E7DCCF] bg-[#FFF8F0] px-4 py-2.5">
          <div>
            <span className="block text-[10px] font-bold uppercase text-[#3B2F2F]/50">
              Total Unlocked
            </span>
            <span className="font-['JetBrains_Mono'] text-sm font-bold tabular-nums text-[#3B2F2F]">
              {unlockedCount} / {totalBadges} ({overallPercent}%)
            </span>
          </div>
          <div className="h-2 w-28 overflow-hidden rounded-full bg-[#E7DCCF]/50">
            <div
              className="h-full rounded-full bg-[#65A30D] transition-all duration-500"
              style={{ width: `${overallPercent}%` }}
            />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="space-y-5">
          <SkeletonGroup count={1} variant="card" className="h-36" />
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            <SkeletonGroup count={8} variant="card" className="h-48" />
          </div>
        </div>
      ) : (
        <>
          <AlmostThereSpotlight
            badges={almostThereBadges}
            onSelect={setSelectedBadge}
          />

          <div className="flex flex-col gap-3 pb-1 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {CATEGORIES.map((category) => {
                const Icon = category.icon;
                const active = activeCategory === category.id;

                return (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => setActiveCategory(category.id)}
                    className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all active:scale-95 ${
                      active
                        ? "bg-[#3B2F2F] text-[#FFF8F0]"
                        : "border border-[#E7DCCF] bg-[#FFFCF7] text-[#3B2F2F]/70 hover:bg-[#FFF8F0]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {category.label} ({categoryCounts[category.id] || 0})
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setShowUnlockedOnly((current) => !current)}
              aria-pressed={showUnlockedOnly}
              className={`shrink-0 self-start rounded-xl border px-3 py-1.5 text-xs font-bold transition-all active:scale-95 lg:self-auto ${
                showUnlockedOnly
                  ? "border-[#FDE68A] bg-[#FEF3C7] text-[#D97706]"
                  : "border-[#E7DCCF] bg-[#FFFCF7] text-[#3B2F2F]/60"
              }`}
            >
              Unlocked Only ({unlockedCount})
            </button>
          </div>

          {filteredBadges.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E7DCCF] bg-[#FFFCF7] p-10 text-center">
              <Trophy className="mx-auto h-10 w-10 text-[#D97706]" />
              <h2 className="mt-3 text-sm font-bold text-[#3B2F2F]">
                No badges to show
              </h2>
              <p className="mt-1 text-xs text-[#3B2F2F]/50">
                Try a different category or keep studying to unlock more.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {filteredBadges.map((badge) => (
                <BadgeCard
                  key={badge.id}
                  badge={badge}
                  onClick={() => setSelectedBadge(badge)}
                />
              ))}
            </div>
          )}
        </>
      )}

      <BadgeDetailModal
        badge={selectedBadge}
        isOpen={Boolean(selectedBadge)}
        onClose={() => setSelectedBadge(null)}
      />

      {almostThereBadges.length === 0 && !loading && totalBadges > 0 ? (
        <p className="flex items-center justify-center gap-1.5 text-xs text-[#3B2F2F]/40">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Start a session to move a badge into the spotlight.
        </p>
      ) : null}
    </div>
  );
}

export default Achievements;
