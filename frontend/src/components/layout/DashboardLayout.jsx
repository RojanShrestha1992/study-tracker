import { useEffect } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar.jsx";
import ToastContainer from "../ui/ToastContainer.jsx";
import useUserStore from "../../stores/userStore.js";
import useSettingsStore from "../../stores/settingsStore.js";
import useTimerTicker from "../../hooks/useTimerTicker.js";
import useOnboardingStore from "../../stores/onboardingStore.js";
import WelcomeModal from "../onboarding/WelcomeModal.jsx";
import OnboardingSpotlight from "../onboarding/OnboardingSpotlight.jsx";

function DashboardLayout() {
  const fetchUser = useUserStore((state) => state.fetchUser);
  const loading = useUserStore((state) => state.loading);

  useTimerTicker();

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  const user = useUserStore((s) => s.user);
  const userId = useUserStore((s) => s.user?._id);
  const fetchSettings = useSettingsStore((state) => state.fetchSettings);
  const initOnboarding = useOnboardingStore((state) => state.initOnboarding);

  useEffect(() => {
    if (userId) fetchSettings();
  }, [fetchSettings, userId]);

  useEffect(() => {
    initOnboarding(user);
  }, [initOnboarding, user]);

  // Only show the full-page spinner on the initial load, never during a
  // background refresh after an action (e.g. completing a task).
  if (loading && !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream text-espresso">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-warmgray">Loading your workspace...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream text-espresso">
      <div className="flex">
        <Sidebar />
        <main className="flex-1 p-4 md:p-8">
          <Outlet />
        </main>
      </div>
      <ToastContainer />
      <WelcomeModal />
      <OnboardingSpotlight />
    </div>
  );
}

export default DashboardLayout;
