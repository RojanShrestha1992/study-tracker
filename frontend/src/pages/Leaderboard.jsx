import { useEffect, useState } from "react";
import { Trophy } from "lucide-react";
import api from "../utils/api.js";
import useToastStore from "../stores/toastStore.js";
import PersonalStandingStrip from "../components/leaderboard/PersonalStandingStrip.jsx";
import PodiumStage from "../components/leaderboard/PodiumStage.jsx";
import LeaderboardRoster from "../components/leaderboard/LeaderboardRoster.jsx";
import { SkeletonGroup } from "../components/ui/SkeletonLoader.jsx";
import { computeUserStanding } from "../utils/leaderboardUtils.js";

const LEADERBOARD_FETCH_LIMIT = 1000;

function Leaderboard() {
  const addToast = useToastStore((state) => state.addToast);
  const [scholars, setScholars] = useState([]);
  const [currentUserId, setCurrentUserId] = useState(null);
  const [totalScholars, setTotalScholars] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadLeaderboard() {
      try {
        setLoading(true);
        const { data } = await api.get("/api/leaderboard", {
          params: { skip: 0, limit: LEADERBOARD_FETCH_LIMIT },
        });

        if (!active) return;

        const nextScholars = Array.isArray(data?.leaderboard)
          ? data.leaderboard
          : [];
        setScholars(nextScholars);
        setCurrentUserId(data?.currentUser?.userId || null);
        setTotalScholars(
          Number(data?.totalUsers) || nextScholars.length || 0,
        );
      } catch (error) {
        if (active) {
          addToast(
            error.response?.data?.message || "Unable to load leaderboard",
            "error",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadLeaderboard();

    return () => {
      active = false;
    };
  }, [addToast]);

  const standing = computeUserStanding(
    scholars,
    currentUserId,
    totalScholars,
  );
  const topThree = scholars.slice(0, 3);

  return (
    <div className="mx-auto max-w-4xl space-y-6 font-['Outfit'] text-[#3B2F2F]">
      <div>
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#D97706]">
          <Trophy className="h-4 w-4" aria-hidden="true" />
          <span>Global Rankings</span>
        </div>
        <h1 className="mt-1 text-2xl font-bold text-[#3B2F2F] sm:text-3xl">
          Leaderboard
        </h1>
        <p className="mt-0.5 text-xs text-[#3B2F2F]/60">
          Top scholars ranked by all-time earned XP.
        </p>
      </div>

      {loading ? (
        <div className="space-y-6">
          <SkeletonGroup count={1} variant="card" className="h-24 rounded-2xl" />
          <div className="grid gap-4 sm:grid-cols-3">
            <SkeletonGroup count={3} variant="card" className="h-56" />
          </div>
          <section className="space-y-2 rounded-2xl border border-[#E7DCCF] bg-[#FFFCF7] p-5">
            <SkeletonGroup count={6} variant="list-item" />
          </section>
        </div>
      ) : scholars.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#E7DCCF] bg-[#FFFCF7] p-10 text-center">
          <Trophy className="mx-auto h-10 w-10 text-[#D97706]" />
          <h2 className="mt-3 text-sm font-bold text-[#3B2F2F]">
            Leaderboard is empty
          </h2>
          <p className="mt-1 text-xs text-[#3B2F2F]/50">
            Be the first! Complete a study session to appear here.
          </p>
        </div>
      ) : (
        <>
          <PersonalStandingStrip standing={standing} />
          <PodiumStage topThree={topThree} currentUserId={currentUserId} />
          <LeaderboardRoster
            scholars={scholars}
            currentUserId={currentUserId}
          />
        </>
      )}
    </div>
  );
}

export default Leaderboard;
