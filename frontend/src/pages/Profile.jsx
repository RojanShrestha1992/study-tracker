import { useEffect, useMemo, useState } from "react";
import api from "../utils/api.js";
import useToastStore from "../stores/toastStore.js";
import useUserStore from "../stores/userStore.js";
import SkeletonLoader from "../components/ui/SkeletonLoader.jsx";
import ProfileHero from "../components/profile/ProfileHero.jsx";
import ScholarDossier from "../components/profile/ScholarDossier.jsx";
import EditProfileModal from "../components/profile/EditProfileModal.jsx";
import { normalizeBadge } from "../utils/achievementUtils.js";

function ProfileSkeleton() {
  return (
    <section className="grid gap-4 md:grid-cols-12">
      <div className="rounded-3xl border border-[#E7DCCF] bg-[#FFFCF7] p-6 shadow-warm md:col-span-7">
        <SkeletonLoader variant="text" className="w-48" />
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <SkeletonLoader variant="stat" />
          <SkeletonLoader variant="stat" />
          <SkeletonLoader variant="stat" />
        </div>
        <SkeletonLoader variant="card" className="mt-4 h-20" />
      </div>
      <div className="flex flex-col gap-4 md:col-span-5">
        <SkeletonLoader variant="card" className="h-32" />
        <SkeletonLoader variant="card" className="flex-1" />
      </div>
    </section>
  );
}

function Profile() {
  const addToast = useToastStore((state) => state.addToast);
  const user = useUserStore((state) => state.user);

  const [stats, setStats] = useState(null);
  const [badges, setBadges] = useState([]);
  const [badgeTotal, setBadgeTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        setLoading(true);
        const [statsResponse, badgesResponse] = await Promise.all([
          api.get("/api/user/me/stats"),
          api.get("/api/badges/me"),
        ]);

        if (!active) return;

        setStats(statsResponse.data);
        setBadges(
          Array.isArray(badgesResponse.data?.badges)
            ? badgesResponse.data.badges
            : [],
        );
        setBadgeTotal(Number(badgesResponse.data?.totalBadges || 0));
      } catch (error) {
        addToast(
          error.response?.data?.message || "Unable to load profile",
          "error",
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, [addToast]);

  const normalizedBadges = useMemo(
    () => badges.map((badge) => normalizeBadge(badge)),
    [badges],
  );

  const unlockedBadges = useMemo(
    () =>
      normalizedBadges
        .filter((badge) => badge.isUnlocked)
        .sort(
          (first, second) =>
            (Date.parse(second.unlockedAt) || 0) -
            (Date.parse(first.unlockedAt) || 0),
        ),
    [normalizedBadges],
  );

  const totalBadges =
    Number(stats?.totalBadgesMasterList || 0) ||
    badgeTotal ||
    normalizedBadges.length;

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5 font-['Outfit'] text-[#3B2F2F]">
      <ProfileHero user={user} onEdit={() => setEditOpen(true)} />

      {loading ? (
        <ProfileSkeleton />
      ) : (
        <ScholarDossier
          stats={stats}
          user={user}
          unlockedBadges={unlockedBadges}
          totalBadges={totalBadges}
        />
      )}

      {editOpen ? (
        <EditProfileModal
          user={user}
          onClose={() => setEditOpen(false)}
        />
      ) : null}
    </div>
  );
}

export default Profile;
