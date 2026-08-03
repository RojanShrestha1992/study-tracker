import { create } from "zustand";
import { persist } from "zustand/middleware";
import api from "../utils/api.js";
import { playSound } from "../utils/sounds.js";
import useUserStore from "./userStore.js";
import useSoundStore from "./soundStore.js";
import useToastStore from "./toastStore.js";

const initialState = {
  mode: "focus",
  timeLeft: 1500,
  isRunning: false,
  sessionCount: 1,
  selectedSubjectId: null,
  selectedTaskId: null,
  lastSessionResult: null,
  sessionsToday: 0,
  lastSessionDate: "",
  cratesOpened: 0,
};

const DEFAULT_SETTINGS = {
  workDuration: 25,
  shortBreak: 5,
  longBreak: 15,
  sessionsBeforeLongBreak: 4,
};

// The countdown interval lives at module level so it keeps running even when
// no page is mounted (e.g. the user navigated away from the timer).
let tickInterval = null;

function getDurationForMode(mode, settings) {
  const dur = settings || DEFAULT_SETTINGS;
  if (mode === "focus") return dur.workDuration * 60;
  if (mode === "shortBreak") return dur.shortBreak * 60;
  return dur.longBreak * 60;
}

function startTicking() {
  if (tickInterval) return;
  tickInterval = setInterval(() => {
    useTimerStore.getState().tick();
  }, 1000);
}

function stopTicking() {
  if (tickInterval) {
    clearInterval(tickInterval);
    tickInterval = null;
  }
}

async function handleTimerComplete() {
  const state = useTimerStore.getState();
  const user = useUserStore.getState().user;
  const soundEnabled = useSoundStore.getState().soundEnabled;

  if (state.mode === "focus") {
    playSound("timerComplete", soundEnabled);

    if (user?.settings) {
      try {
        const { data } = await api.post("/api/sessions", {
          subjectId: state.selectedSubjectId,
          taskId: null,
          duration: user.settings.workDuration,
        });

        useTimerStore.setState({ lastSessionResult: data });
        useToastStore
          .getState()
          .addToast(`+${data.xpEarned} XP earned`, "badge");

        const nextMode =
          state.sessionCount >= user.settings.sessionsBeforeLongBreak
            ? "longBreak"
            : "shortBreak";
        const nextSessionCount =
          state.sessionCount >= user.settings.sessionsBeforeLongBreak
            ? 1
            : state.sessionCount + 1;

        useTimerStore.setState({ sessionCount: nextSessionCount });

        // Track how many focus sessions were completed today (daily progress).
        const todayKey = new Date().toISOString().slice(0, 10);
        const current = useTimerStore.getState();
        const isNewDay = current.lastSessionDate !== todayKey;
        const sessionsToday = isNewDay ? 1 : (current.sessionsToday || 0) + 1;
        useTimerStore.setState({
          sessionsToday,
          lastSessionDate: todayKey,
          ...(isNewDay ? { cratesOpened: 0 } : {}),
        });

        useTimerStore.getState().switchMode(nextMode, user.settings);
      } catch (error) {
        useToastStore
          .getState()
          .addToast(
            error.response?.data?.message || "Unable to save session",
            "error",
          );
        useTimerStore.getState().switchMode("shortBreak", user.settings);
      }
    }
  } else {
    playSound("breakComplete", soundEnabled);
    const settings = user?.settings || DEFAULT_SETTINGS;
    useTimerStore.getState().switchMode("focus", settings);
  }
}

const useTimerStore = create(
  persist(
    (set, get) => ({
      ...initialState,

      start: () => {
        set({ isRunning: true });
        startTicking();
      },
      pause: () => {
        set({ isRunning: false });
        stopTicking();
      },
      reset: (settings) => {
        const dur = settings || DEFAULT_SETTINGS;

        set({
          isRunning: false,
          mode: "focus",
          timeLeft: getDurationForMode("focus", dur),
          sessionCount: 1,
        });
        stopTicking();
      },
      skip: (settings) => {
        set((state) => {
          const dur = settings || DEFAULT_SETTINGS;
          const { mode, sessionCount } = state;

          if (mode === "focus") {
            const nextMode =
              sessionCount >= dur.sessionsBeforeLongBreak
                ? "longBreak"
                : "shortBreak";
            return {
              mode: nextMode,
              timeLeft: getDurationForMode(nextMode, dur),
              isRunning: false,
            };
          }

          return {
            mode: "focus",
            timeLeft: getDurationForMode("focus", dur),
            isRunning: false,
          };
        });
        stopTicking();
      },
      tick: () => {
        const { timeLeft } = get();
        if (timeLeft <= 0) return;

        const next = timeLeft - 1;
        set({ timeLeft: next });

        if (next === 0) {
          stopTicking();
          handleTimerComplete();
        }
      },
      setSubject: (id) => set({ selectedSubjectId: id, selectedTaskId: null }),
      setTask: (id) => set({ selectedTaskId: id }),
      switchMode: (newMode, durations) => {
        set({
          mode: newMode,
          timeLeft: getDurationForMode(newMode, durations),
          isRunning: false,
        });
        stopTicking();
      },
      initTimer: (settings) => {
        const current = get();
        const target = getDurationForMode(current.mode, settings);

        if (!current.isRunning && current.timeLeft !== target) {
          set({ timeLeft: target });
        }
      },
      clearSessionResult: () => set({ lastSessionResult: null }),
      openCrate: () => {
        const { sessionsToday, cratesOpened } = get();
        if (sessionsToday > cratesOpened) {
          set({ cratesOpened: cratesOpened + 1 });
          return true;
        }
        return false;
      },
    }),
    {
      name: "study-tracker-timer",
      partialize: (state) => ({
        mode: state.mode,
        timeLeft: state.timeLeft,
        isRunning: state.isRunning,
        sessionCount: state.sessionCount,
        selectedSubjectId: state.selectedSubjectId,
        selectedTaskId: state.selectedTaskId,
      }),
      onRehydrateStorage: () => (state) => {
        // Resume a timer that was running when the page was reloaded.
        if (state?.isRunning) {
          startTicking();
        }
      },
    },
  ),
);

export default useTimerStore;
