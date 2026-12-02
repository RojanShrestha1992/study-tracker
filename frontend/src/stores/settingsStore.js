import { create } from "zustand";
import { persist } from "zustand/middleware";
import api from "../utils/api.js";
import useToastStore from "./toastStore.js";

export const DEFAULT_SETTINGS = Object.freeze({
  focusDuration: 25,
  shortBreakDuration: 5,
  longBreakDuration: 15,
  sessionsBeforeLongBreak: 4,
  soundEnabled: true,
  soundVolume: 0.8,
  soundTheme: "zen-bell",
  autoStartBreaks: false,
  autoStartFocus: false,
  dailyGoalHours: 4,
});

const SOUND_THEMES = new Set(["zen-bell", "digital-chime", "soft-wood"]);

function clampNumber(value, fallback, min, max) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, number));
}

function normalizeSettings(rawSettings = {}) {
  return {
    focusDuration: Math.round(
      clampNumber(
        rawSettings.focusDuration ?? rawSettings.workDuration,
        DEFAULT_SETTINGS.focusDuration,
        1,
        180,
      ),
    ),
    shortBreakDuration: Math.round(
      clampNumber(
        rawSettings.shortBreakDuration ?? rawSettings.shortBreak,
        DEFAULT_SETTINGS.shortBreakDuration,
        1,
        60,
      ),
    ),
    longBreakDuration: Math.round(
      clampNumber(
        rawSettings.longBreakDuration ?? rawSettings.longBreak,
        DEFAULT_SETTINGS.longBreakDuration,
        1,
        120,
      ),
    ),
    sessionsBeforeLongBreak: Math.round(
      clampNumber(
        rawSettings.sessionsBeforeLongBreak,
        DEFAULT_SETTINGS.sessionsBeforeLongBreak,
        2,
        12,
      ),
    ),
    soundEnabled:
      rawSettings.soundEnabled === undefined
        ? DEFAULT_SETTINGS.soundEnabled
        : Boolean(rawSettings.soundEnabled),
    soundVolume: Number(
      clampNumber(
        rawSettings.soundVolume,
        DEFAULT_SETTINGS.soundVolume,
        0,
        1,
      ).toFixed(2),
    ),
    soundTheme: SOUND_THEMES.has(rawSettings.soundTheme)
      ? rawSettings.soundTheme
      : DEFAULT_SETTINGS.soundTheme,
    autoStartBreaks:
      rawSettings.autoStartBreaks === undefined
        ? DEFAULT_SETTINGS.autoStartBreaks
        : Boolean(rawSettings.autoStartBreaks),
    autoStartFocus:
      rawSettings.autoStartFocus === undefined
        ? DEFAULT_SETTINGS.autoStartFocus
        : Boolean(rawSettings.autoStartFocus),
    dailyGoalHours: Number(
      clampNumber(
        rawSettings.dailyGoalHours,
        DEFAULT_SETTINGS.dailyGoalHours,
        0.5,
        24,
      ).toFixed(1),
    ),
  };
}

function settingsEqual(first, second) {
  return (
    JSON.stringify(normalizeSettings(first)) ===
    JSON.stringify(normalizeSettings(second))
  );
}

function getErrorMessage(error, fallback) {
  return error?.response?.data?.message || error?.message || fallback;
}

const useSettingsStore = create(
  persist(
    (set, get) => ({
      settings: { ...DEFAULT_SETTINGS },
      initialSettings: { ...DEFAULT_SETTINGS },
      isDirty: false,
      isLoading: false,
      error: null,

      updateSetting: (key, value) => {
        set((state) => {
          const settings = normalizeSettings({
            ...state.settings,
            [key]: value,
          });

          return {
            settings,
            isDirty: !settingsEqual(settings, state.initialSettings),
            error: null,
          };
        });
      },

      setSettings: (newSettings) => {
        const settings = normalizeSettings(newSettings);
        set({
          settings,
          initialSettings: settings,
          isDirty: false,
          error: null,
        });
      },

      fetchSettings: async () => {
        set({ isLoading: true, error: null });

        try {
          const { data } = await api.get("/api/user/me/settings");
          const settings = normalizeSettings(data?.settings ?? data);
          set({
            settings,
            initialSettings: settings,
            isDirty: false,
            isLoading: false,
          });
          return settings;
        } catch (error) {
          const message = getErrorMessage(error, "Unable to load settings");
          set({ isLoading: false, error: message });
          return null;
        }
      },

      saveSettings: async () => {
        const settings = normalizeSettings(get().settings);
        set({ isLoading: true, error: null });

        try {
          const { data } = await api.patch("/api/user/me/settings", settings);
          const savedSettings = normalizeSettings(data?.settings ?? data ?? settings);
          set({
            settings: savedSettings,
            initialSettings: savedSettings,
            isDirty: false,
            isLoading: false,
          });
          return { success: true, settings: savedSettings };
        } catch (error) {
          const message = getErrorMessage(error, "Unable to save settings");
          set({ isLoading: false, error: message });
          return { success: false, error: message };
        }
      },

      syncSingleSetting: async (key, value) => {
        const previousValue = get().settings[key];
        get().updateSetting(key, value);

        try {
          const { data } = await api.patch("/api/user/me/settings", {
            [key]: value,
          });
          const savedSettings = normalizeSettings(
            data?.settings ?? data ?? { ...get().settings, [key]: value },
          );

          set((state) => {
            const initialSettings = {
              ...state.initialSettings,
              [key]: savedSettings[key],
            };

            return {
              initialSettings,
              isDirty: !settingsEqual(state.settings, initialSettings),
              error: null,
            };
          });

          return { success: true, settings: savedSettings };
        } catch (error) {
          const message = getErrorMessage(error, "Unable to update setting");
          get().updateSetting(key, previousValue);
          set({ error: message });
          useToastStore.getState().addToast(message, "error");
          return { success: false, error: message };
        }
      },

      setSoundEnabled: (value) => get().syncSingleSetting("soundEnabled", value),

      toggleSound: () =>
        get().setSoundEnabled(!get().settings.soundEnabled),

      resetToDefaults: () => {
        const settings = { ...DEFAULT_SETTINGS };
        set({
          settings,
          isDirty: !settingsEqual(settings, get().initialSettings),
          error: null,
        });
      },
    }),
    {
      name: "studymitra-settings-storage",
      partialize: (state) => ({
        settings: state.settings,
        initialSettings: state.initialSettings,
      }),
    },
  ),
);

export default useSettingsStore;
