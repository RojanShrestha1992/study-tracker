import { create } from "zustand";
import api from "../utils/api.js";
import useUserStore from "./userStore.js";
import useToastStore from "./toastStore.js";

export const ONBOARDING_STEPS = [
  {
    target: '[data-tour="stats-overview"]',
    title: "Gamification & Daily Streaks",
    description:
      "Track your daily study streak, level progression, and total XP earned. Keep your streak alive by completing at least one session every 24 hours.",
    icon: "Flame",
    placement: "bottom",
  },
  {
    target: '[data-tour="timer-card"]',
    title: "Enhanced Pomodoro Timer",
    description:
      "Set your focus duration, select your target subject & chapter, and earn 10 XP per study minute. Use Pause, Resume, and +5m extension controls on the fly.",
    icon: "Clock",
    placement: "left",
  },
  {
    target: '[data-tour="subjects-nav"]',
    title: "Subjects & Chapter Curriculum",
    description:
      "Organize each subject into a clean chapter checklist. Track completion percentages and jump straight into a focused study session.",
    icon: "BookOpen",
    placement: "right",
  },
  {
    target: '[data-tour="tasks-nav"]',
    title: "Task Management & AI Breakdown",
    description:
      "Break complex subjects into bite-sized actionable tasks. Earn +100 XP for every task marked completed.",
    icon: "CheckSquare",
    placement: "right",
  },
  {
    target: '[data-tour="groups-nav"]',
    title: "Study Groups & Collaboration",
    description:
      "Form study groups with classmates, pool your study hours toward weekly group goals, and climb the group leaderboard together.",
    icon: "Users",
    placement: "right",
  },
  {
    target: '[data-tour="rewards-nav"]',
    title: "Badges & Global Leaderboard",
    description:
      "Unlock 25 unique achievement badges as you hit study milestones and compete for top ranks on the global leaderboard.",
    icon: "Trophy",
    placement: "right",
  },
];

function syncUserFlag(hasCompletedOnboarding) {
  const user = useUserStore.getState().user;
  if (!user) return;
  useUserStore.setState({ user: { ...user, hasCompletedOnboarding } });
}

async function persistOnboarding(hasCompletedOnboarding) {
  try {
    const endpoint = hasCompletedOnboarding
      ? "/api/users/complete-onboarding"
      : "/api/users/reset-onboarding";
    await api.patch(endpoint);
    syncUserFlag(hasCompletedOnboarding);
    return true;
  } catch (error) {
    useToastStore
      .getState()
      .addToast(
        error.response?.data?.message || "Unable to update onboarding status",
        "error",
      );
    return false;
  }
}

const useOnboardingStore = create((set, get) => ({
  isOpen: false,
  isTourActive: false,
  currentStepIndex: 0,
  steps: ONBOARDING_STEPS,
  initializedFor: null,

  initOnboarding: (user) => {
    if (!user || user.hasCompletedOnboarding) return;
    if (get().initializedFor === user._id) return;
    set({
      initializedFor: user._id,
      isOpen: true,
      isTourActive: false,
      currentStepIndex: 0,
    });
  },

  startTour: () =>
    set({ isOpen: false, isTourActive: true, currentStepIndex: 0 }),

  nextStep: () => {
    const { currentStepIndex, steps, finishTour } = get();
    if (currentStepIndex >= steps.length - 1) {
      void finishTour();
      return;
    }
    set({ currentStepIndex: currentStepIndex + 1 });
  },

  prevStep: () =>
    set((state) => ({
      currentStepIndex: Math.max(0, state.currentStepIndex - 1),
    })),

  skipTour: async () => {
    set({ isOpen: false, isTourActive: false, currentStepIndex: 0 });
    await persistOnboarding(true);
  },

  finishTour: async () => {
    set({ isTourActive: false, currentStepIndex: 0 });
    await persistOnboarding(true);
  },

  restartTour: () =>
    set({ isOpen: false, isTourActive: true, currentStepIndex: 0 }),

  resetTour: async () => {
    set({ isOpen: false, isTourActive: false, currentStepIndex: 0 });
    await persistOnboarding(false);
  },
}));

export default useOnboardingStore;
