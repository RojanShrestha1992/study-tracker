import { useEffect, useMemo, useState } from "react";
import api from "../utils/api.js";
import useToastStore from "../stores/toastStore.js";
import useUserStore from "../stores/userStore.js";
import { getGreeting, getMotivationalMessage } from "../utils/greetings.js";
import { getLevelInfo } from "../utils/leveling.js";
import DashboardHeader from "../components/dashboard/DashboardHeader.jsx";
import StudyHeatmap from "../components/dashboard/StudyHeatmap.jsx";
import TodayTasksWidget from "../components/dashboard/TodayTasksWidget.jsx";
import LevelProgressCard from "../components/dashboard/LevelProgressCard.jsx";
import CompactBadgesWidget from "../components/dashboard/CompactBadgesWidget.jsx";
import RecentSessionsWidget from "../components/dashboard/RecentSessionsWidget.jsx";

function DashboardSkeleton() {
  return (
    <div className="mx-auto max-w-7xl space-y-4">
      <div className="h-24 animate-pulse rounded-2xl border border-[#E7DCCF] bg-[#FFFCF7]" />
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <div className="h-64 animate-pulse rounded-2xl border border-[#E7DCCF] bg-[#FFFCF7]" />
          <div className="h-48 animate-pulse rounded-2xl border border-[#E7DCCF] bg-[#FFFCF7]" />
        </div>
        <div className="space-y-4 lg:col-span-5">
          <div className="h-40 animate-pulse rounded-2xl border border-[#E7DCCF] bg-[#FFFCF7]" />
          <div className="h-28 animate-pulse rounded-2xl border border-[#E7DCCF] bg-[#FFFCF7]" />
          <div className="h-48 animate-pulse rounded-2xl border border-[#E7DCCF] bg-[#FFFCF7]" />
        </div>
      </div>
    </div>
  );
}

function Dashboard() {
  const addToast = useToastStore((state) => state.addToast);
  const fetchUser = useUserStore((state) => state.fetchUser);
  const storeUser = useUserStore((state) => state.user);

  const [dashboard, setDashboard] = useState(null);
  const [heatmap, setHeatmap] = useState({ days: [], stats: null });
  const [loading, setLoading] = useState(true);

  const greeting = useMemo(() => getGreeting(), []);

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        setLoading(true);

        const [dashboardResponse, heatmapResponse] = await Promise.all([
          api.get("/api/dashboard"),
          api
            .get("/api/sessions/heatmap", { params: { days: 112 } })
            .catch(() => null),
        ]);

        if (!active) return;

        setDashboard(dashboardResponse.data?.data || null);

        const heatmapPayload = heatmapResponse?.data;
        if (heatmapPayload?.success) {
          setHeatmap({
            days: heatmapPayload.days || [],
            stats: heatmapPayload.stats || null,
          });
        }
      } catch (error) {
        addToast(
          error.response?.data?.message || "Unable to load dashboard",
          "error",
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDashboard();

    return () => {
      active = false;
    };
  }, [addToast]);

  const todaySessionsCount = dashboard?.todaySessionsCount || 0;
  const todayStudyMinutes = dashboard?.todayStudyMinutes || 0;
  const dashboardUser = dashboard?.user || {};
  const totalXP = Number(dashboardUser.totalXP ?? storeUser?.totalXP ?? 0);
  const levelInfo = dashboardUser.levelInfo || getLevelInfo(totalXP);

  const todayTasks = dashboard?.todayTasks || [];
  const recentBadges = dashboard?.recentBadges || [];
  const recentSessions = dashboard?.recentSessions || [];

  const headerUser = {
    username: dashboardUser.name || storeUser?.name,
    currentLevel: levelInfo.level,
    currentStreak:
      dashboardUser.currentStreak ?? storeUser?.currentStreak ?? 0,
    totalXP,
    todayStudyMinutes,
  };

  const refreshDashboard = async () => {
    try {
      const { data } = await api.get("/api/dashboard");
      setDashboard(data?.data || null);
    } catch (error) {
      addToast(
        error.response?.data?.message || "Unable to load dashboard",
        "error",
      );
    }
  };

  const handleQuickComplete = async (taskId) => {
    const previousDashboard = dashboard;

    setDashboard((prev) => {
      if (!prev) return prev;

      return {
        ...prev,
        todayTasks: prev.todayTasks.map((task) =>
          task._id === taskId ? { ...task, status: "completed" } : task,
        ),
      };
    });

    try {
      await api.put(`/api/tasks/${taskId}/complete`);
      await fetchUser();
      await refreshDashboard();
    } catch (error) {
      setDashboard(previousDashboard);
      addToast(
        error.response?.data?.message || "Unable to complete task",
        "error",
      );
    }
  };

  if (loading || !dashboard) {
    return (
      <div className="font-['Outfit'] text-[#3B2F2F]">
        <DashboardSkeleton />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-4 font-['Outfit'] text-[#3B2F2F]">
      <div data-tour="timer-card">
        <DashboardHeader
          user={headerUser}
          greetingText={greeting.text}
          subtitle={getMotivationalMessage(
            headerUser.currentStreak,
            todaySessionsCount,
          )}
        />
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <div data-tour="stats-overview">
            <StudyHeatmap heatmapData={heatmap.days} stats={heatmap.stats} />
          </div>
          <TodayTasksWidget
            tasks={todayTasks}
            onComplete={handleQuickComplete}
          />
        </div>

        <div className="space-y-4 lg:col-span-5">
          <LevelProgressCard
            user={{ ...dashboardUser, totalXP, levelInfo }}
          />
          <CompactBadgesWidget badges={recentBadges} />
          <RecentSessionsWidget sessions={recentSessions} />
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
