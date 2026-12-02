import { useEffect } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar.jsx";
import ToastContainer from "../ui/ToastContainer.jsx";
import useUserStore from "../../stores/userStore.js";
import useSoundStore from "../../stores/soundStore.js";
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
  const initOnboarding = useOnboardingStore((state) => state.initOnboarding);

  useEffect(() => {
    if (user?.settings?.soundEnabled !== undefined) {
      useSoundStore.getState().initFromUser(user);
    }
  }, [user]);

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
