import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import api from '../utils/api.js';
import { playSound } from '../utils/sounds.js';
import useUserStore from './userStore.js';
import useSettingsStore from './settingsStore.js';
import useToastStore from './toastStore.js';

const DEFAULT_DURATIONS = {
  pomodoro: 25,
  shortBreak: 5,
  longBreak: 15,
};

const API_MODES = {
  pomodoro: 'pomodoro',
  shortBreak: 'short_break',
  longBreak: 'long_break',
};

const MIN_XP_SECONDS = 60;
const COMPLETION_LOCK_KEY = 'studymitra-timer-completion-lock';
const COMPLETION_LOCK_TTL = 10 * 60 * 1000;

function normalizeMode(mode) {
  return Object.prototype.hasOwnProperty.call(DEFAULT_DURATIONS, mode)
    ? mode
    : 'pomodoro';
}

function durationForMode(mode, settings) {
  if (!settings) return DEFAULT_DURATIONS[mode];

  if (mode === 'shortBreak') {
    return (
      Number(settings.shortBreakDuration ?? settings.shortBreak) ||
      DEFAULT_DURATIONS.shortBreak
    );
  }
  if (mode === 'longBreak') {
    return (
      Number(settings.longBreakDuration ?? settings.longBreak) ||
      DEFAULT_DURATIONS.longBreak
    );
  }
  return (
    Number(settings.focusDuration ?? settings.workDuration) ||
    DEFAULT_DURATIONS.pomodoro
  );
}

function buildIdlePatch(mode, minutes) {
  const safeMinutes = Math.max(1, Math.floor(Number(minutes) || 25));
  const totalSeconds = safeMinutes * 60;

  return {
    mode,
    durationMinutes: safeMinutes,
    totalSeconds,
    remainingSeconds: totalSeconds,
    elapsedSeconds: 0,
    isActive: false,
    isPaused: false,
    pauseCount: 0,
    startedAt: null,
    lastTickAt: null,
    endsAt: null,
    showSummaryModal: false,
    lastSessionSummary: null,
    isCompleting: false,
  };
}

function getErrorMessage(error, fallback) {
  return error?.response?.data?.message || error?.message || fallback;
}

function readCompletionLock() {
  if (typeof window === 'undefined') return null;

  try {
    const raw = window.localStorage.getItem(COMPLETION_LOCK_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function acquireCompletionLock(sessionKey) {
  try {
    const now = Date.now();
    const lock = readCompletionLock();
    const lockAge =
      lock && Number.isFinite(Number(lock.at)) ? now - Number(lock.at) : Infinity;

    if (lock?.sessionKey === sessionKey && lockAge < COMPLETION_LOCK_TTL) {
      return false;
    }

    window.localStorage.setItem(
      COMPLETION_LOCK_KEY,
      JSON.stringify({ sessionKey, at: now }),
    );
    return true;
  } catch {
    return true;
  }
}

function clearCompletionLock(sessionKey) {
  const lock = readCompletionLock();
  if (lock?.sessionKey !== sessionKey) return;

  try {
    window.localStorage.removeItem(COMPLETION_LOCK_KEY);
  } catch {
    return;
  }
}

const useTimerStore = create(
  persist(
    (set, get) => {
      function synchronize() {
        const state = get();
        if (!state.isActive || state.isPaused || state.isCompleting) return state;

        const now = Date.now();
        const lastTickAt = Number(state.lastTickAt) || now;
        const deadline = Number(state.endsAt) || now;
        const effectiveNow = Math.min(now, deadline);
        const rawDeltaSeconds = Math.floor((effectiveNow - lastTickAt) / 1000);

        if (rawDeltaSeconds <= 0) return state;

        const deltaSeconds = Math.min(rawDeltaSeconds, state.remainingSeconds);
        if (deltaSeconds <= 0) return state;

        set({
          elapsedSeconds: Math.min(
            state.totalSeconds,
            state.elapsedSeconds + deltaSeconds,
          ),
          remainingSeconds: Math.max(0, state.remainingSeconds - deltaSeconds),
          lastTickAt: lastTickAt + deltaSeconds * 1000,
        });

        return get();
      }

      return {
        mode: 'pomodoro',
        durationMinutes: 25,
        totalSeconds: 1500,
        remainingSeconds: 1500,
        elapsedSeconds: 0,
        isActive: false,
        isPaused: false,
        pauseCount: 0,
        startedAt: null,
        lastTickAt: null,
        endsAt: null,
        selectedSubject: null,
        selectedChapter: null,
        selectedTask: null,
        showSummaryModal: false,
        lastSessionSummary: null,
        isCompleting: false,

        setMode: (mode, settings) => {
          const normalizedMode = normalizeMode(mode);
          set(buildIdlePatch(normalizedMode, durationForMode(normalizedMode, settings)));
        },

        setCustomDuration: (minutes) => {
          const state = get();
          if (state.isActive || state.isPaused) return;

          const safeMinutes = Math.max(1, Math.floor(Number(minutes) || state.durationMinutes));
          set({
            durationMinutes: safeMinutes,
            totalSeconds: safeMinutes * 60,
            remainingSeconds: safeMinutes * 60,
            lastTickAt: null,
            endsAt: null,
          });
        },

        startTimer: () => {
          const state = get();
          if (state.isPaused) {
            get().resumeTimer();
            return;
          }
          if (state.isActive) return;

          const now = Date.now();
          set({
            isActive: true,
            isPaused: false,
            startedAt: new Date(now).toISOString(),
            lastTickAt: now,
            endsAt: now + state.remainingSeconds * 1000,
            isCompleting: false,
          });
        },

        pauseTimer: () => {
          const state = synchronize();
          if (!state.isActive) return;

          if (state.remainingSeconds <= 0) {
            set({ isActive: false, isPaused: false, lastTickAt: null, endsAt: null });
            void get().completeSession();
            return;
          }

          set((current) => ({
            isActive: false,
            isPaused: true,
            pauseCount: current.pauseCount + 1,
            lastTickAt: null,
            endsAt: null,
          }));
        },

        resumeTimer: () => {
          const state = get();
          if (state.isActive || !state.isPaused) return;

          const now = Date.now();
          set({
            isActive: true,
            isPaused: false,
            startedAt: state.startedAt || new Date(now).toISOString(),
            lastTickAt: now,
            endsAt: now + state.remainingSeconds * 1000,
          });
        },

        extendTimer: (minutes) => {
          const state = synchronize();
          if (!state.isActive && !state.isPaused) return;

          const extraMinutes = Math.max(1, Math.floor(Number(minutes) || 0));
          if (!extraMinutes) return;

          const extraSeconds = extraMinutes * 60;
          const nextRemainingSeconds = state.remainingSeconds + extraSeconds;
          const now = Date.now();

          set({
            remainingSeconds: nextRemainingSeconds,
            totalSeconds: state.totalSeconds + extraSeconds,
            durationMinutes: state.durationMinutes + extraMinutes,
            lastTickAt: state.isActive ? now : null,
            endsAt: state.isActive ? now + nextRemainingSeconds * 1000 : null,
          });
        },

        tick: () => {
          const state = synchronize();
          if (
            !state.isActive ||
            state.isPaused ||
            state.isCompleting ||
            state.remainingSeconds > 0
          ) {
            return;
          }

          set({ isActive: false, isPaused: false, lastTickAt: null, endsAt: null });
          void get().completeSession();
        },

        setContext: (context = {}) => {
          const next = {};

          if (Object.prototype.hasOwnProperty.call(context, 'subject')) {
            next.selectedSubject = context.subject;
          }
          if (Object.prototype.hasOwnProperty.call(context, 'chapter')) {
            next.selectedChapter = context.chapter;
          }
          if (Object.prototype.hasOwnProperty.call(context, 'task')) {
            next.selectedTask = context.task;
          }

          set(next);
        },

        resetTimer: () => {
          const { mode, durationMinutes } = get();
          set(buildIdlePatch(mode, durationMinutes));
        },

        completeSession: async () => {
          const state = synchronize();
          if (state.isCompleting) return null;

          if (state.elapsedSeconds < MIN_XP_SECONDS) {
            useToastStore
              .getState()
              .addToast('Study for at least 1 minute to earn XP', 'error');
            return null;
          }

          const sessionKey =
            state.startedAt ||
            `${state.mode}-${state.totalSeconds}-${state.elapsedSeconds}`;

          if (!acquireCompletionLock(sessionKey)) {
            set({ isActive: false, isPaused: false, lastTickAt: null, endsAt: null });
            return null;
          }

          set({
            isActive: false,
            isPaused: false,
            lastTickAt: null,
            endsAt: null,
            isCompleting: true,
          });

          try {
            const { data } = await api.post('/api/sessions/complete', {
              subjectId: state.selectedSubject?._id || null,
              chapterId: state.selectedChapter?._id || null,
              taskId: state.selectedTask?._id || null,
              mode: API_MODES[state.mode] || 'pomodoro',
              plannedDurationMinutes: state.durationMinutes,
              actualElapsedSeconds: state.elapsedSeconds,
              pauseCount: state.pauseCount,
              startedAt:
                state.startedAt ||
                new Date(Date.now() - state.elapsedSeconds * 1000).toISOString(),
            });

            const summary = {
              ...data,
              mode: state.mode,
              durationMinutes: state.durationMinutes,
              actualElapsedSeconds: state.elapsedSeconds,
              pauseCount: state.pauseCount,
              subject: state.selectedSubject,
              chapter: state.selectedChapter,
              task: state.selectedTask,
            };

            set({
              isCompleting: false,
              showSummaryModal: true,
              lastSessionSummary: summary,
            });

            playSound(
              state.mode === 'pomodoro' ? 'timerComplete' : 'breakComplete',
              useSettingsStore.getState().settings.soundEnabled,
            );
            useToastStore
              .getState()
              .addToast(`+${data.xpEarned || 0} XP earned`, 'xp');
            void useUserStore.getState().fetchUser();

            return data;
          } catch (error) {
            clearCompletionLock(sessionKey);
            set({ isCompleting: false });
            useToastStore
              .getState()
              .addToast(getErrorMessage(error, 'Unable to save session'), 'error');
            return null;
          }
        },

        openSummaryModal: (summaryData) =>
          set({ showSummaryModal: true, lastSessionSummary: summaryData }),

        closeSummaryModal: () =>
          set({ showSummaryModal: false, lastSessionSummary: null }),
      };
    },
    {
      name: 'studymitra-timer-storage',
      partialize: (state) => ({
        mode: state.mode,
        durationMinutes: state.durationMinutes,
        totalSeconds: state.totalSeconds,
        remainingSeconds: state.remainingSeconds,
        elapsedSeconds: state.elapsedSeconds,
        isActive: state.isActive,
        isPaused: state.isPaused,
        pauseCount: state.pauseCount,
        startedAt: state.startedAt,
        lastTickAt: state.lastTickAt,
        endsAt: state.endsAt,
        selectedSubject: state.selectedSubject,
        selectedChapter: state.selectedChapter,
        selectedTask: state.selectedTask,
        showSummaryModal: state.showSummaryModal,
        lastSessionSummary: state.lastSessionSummary,
      }),
      merge: (persistedState, currentState) => {
        const merged = { ...currentState, ...(persistedState || {}) };

        if (merged.isActive && !merged.isPaused && !merged.lastTickAt) {
          const now = Date.now();
          return {
            ...merged,
            lastTickAt: now,
            endsAt: now + Math.max(0, merged.remainingSeconds) * 1000,
          };
        }

        return merged;
      },
    },
  ),
);

export default useTimerStore;
