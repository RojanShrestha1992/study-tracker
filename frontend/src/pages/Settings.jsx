import { Fragment, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Coffee,
  Download,
  HelpCircle,
  Loader2,
  Minus,
  Plus,
  RotateCcw,
  Save,
  ShieldAlert,
  Sliders,
  Sparkles,
  SunMedium,
  Target,
  Trash2,
  Volume2,
} from "lucide-react";
import api from "../utils/api.js";
import Modal from "../components/ui/Modal.jsx";
import useSettingsStore from "../stores/settingsStore.js";
import useOnboardingStore from "../stores/onboardingStore.js";
import useTimerStore from "../stores/timerStore.js";
import useToastStore from "../stores/toastStore.js";
import useUserStore from "../stores/userStore.js";

const CHIME_THEMES = [
  {
    id: "zen-bell",
    title: "Tibetan Singing Bowl",
    description: "Calm, resonant bell chime",
  },
  {
    id: "digital-chime",
    title: "Digital Synthesizer",
    description: "Crisp two-tone notification",
  },
  {
    id: "soft-wood",
    title: "Soft Woodblock",
    description: "Subtle acoustic tap",
  },
];

function StepperButton({ onClick, icon: Icon, label }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E7DCCF] bg-[#FFFCF7] text-[#3B2F2F] transition-colors hover:bg-[#E7DCCF]/50 active:scale-90"
    >
      <Icon size={14} aria-hidden="true" />
    </button>
  );
}

function DurationCard({
  label,
  icon: Icon,
  value,
  min,
  max,
  step,
  onChange,
  presets = [],
  activeClass,
  children,
}) {
  return (
    <div className="flex flex-col justify-between space-y-3 rounded-2xl border border-[#E7DCCF] bg-[#FFF8F0] p-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wider text-[#3B2F2F]/60">
          {label}
        </span>
        <Icon size={15} aria-hidden="true" className="text-[#7C6A5D]" />
      </div>

      <div className="flex items-center justify-between">
        <StepperButton
          onClick={() => onChange(Math.max(min, value - step))}
          icon={Minus}
          label={`Decrease ${label}`}
        />
        <div className="text-center font-['JetBrains_Mono'] text-2xl font-bold tabular-nums text-[#3B2F2F]">
          {value}
          <span className="ml-1 text-xs font-medium text-[#3B2F2F]/50">
            min
          </span>
        </div>
        <StepperButton
          onClick={() => onChange(Math.min(max, value + step))}
          icon={Plus}
          label={`Increase ${label}`}
        />
      </div>

      {presets.length ? (
        <div className="flex items-center justify-center gap-1.5 pt-1">
          {presets.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => onChange(preset)}
              className={`rounded-md border px-2 py-0.5 font-['JetBrains_Mono'] text-[10px] transition-all active:scale-95 ${
                value === preset
                  ? activeClass
                  : "border-[#E7DCCF] bg-[#FFFCF7] text-[#3B2F2F]/60 hover:border-[#D97706]/40"
              }`}
            >
              {preset}m
            </button>
          ))}
        </div>
      ) : null}

      {children}
    </div>
  );
}

function Settings() {
  const navigate = useNavigate();
  const addToast = useToastStore((state) => state.addToast);
  const user = useUserStore((state) => state.user);
  const clearUser = useUserStore((state) => state.clearUser);
  const startTour = useOnboardingStore((state) => state.startTour);
  const timerBusy = useTimerStore(
    (state) => state.isActive || state.isPaused || state.isCompleting,
  );
  const timerMode = useTimerStore((state) => state.mode);
  const setMode = useTimerStore((state) => state.setMode);

  const {
    settings,
    isDirty,
    isLoading,
    updateSetting,
    saveSettings,
    resetToDefaults,
    fetchSettings,
  } = useSettingsStore();

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const cycleMinutes =
    settings.focusDuration * settings.sessionsBeforeLongBreak +
    settings.shortBreakDuration * (settings.sessionsBeforeLongBreak - 1) +
    settings.longBreakDuration;

  const handleSave = async () => {
    const result = await saveSettings();

    if (!result.success) {
      addToast(result.error || "Unable to save settings", "error");
      return;
    }

    addToast("Study preferences saved successfully", "success");

    if (timerBusy) {
      addToast("Changes apply after the current session ends", "info");
    } else {
      setMode(timerMode, result.settings);
    }
  };

  const handleReset = () => {
    resetToDefaults();
    addToast("Defaults restored. Save to apply them.", "info");
  };

  const handleExportData = async () => {
    setIsExporting(true);

    try {
      let sessions = [];

      try {
        const { data } = await api.get("/api/sessions", {
          params: { limit: 100 },
        });
        sessions = Array.isArray(data?.sessions) ? data.sessions : [];
      } catch {
        sessions = [];
      }

      const exportData = {
        user: {
          name: user?.name,
          email: user?.email,
          level: user?.level,
          totalXP: user?.totalXP,
          currentStreak: user?.currentStreak,
          longestStreak: user?.longestStreak,
        },
        settings,
        sessions,
        exportedAt: new Date().toISOString(),
      };
      const blob = new Blob([JSON.stringify(exportData, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const downloadAnchor = document.createElement("a");

      downloadAnchor.href = url;
      downloadAnchor.download = `studymitra-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      URL.revokeObjectURL(url);

      addToast("Study records exported as JSON", "success");
    } catch (error) {
      addToast(
        error.response?.data?.message || "Unable to export study records",
        "error",
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmText !== user?.name) {
      addToast(`Please type "${user?.name}" to confirm.`, "error");
      return;
    }

    setIsDeleting(true);

    try {
      await api.delete("/api/user/me");
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      clearUser();
      resetToDefaults();
      addToast("Account permanently deleted", "success");
      navigate("/login", { replace: true });
    } catch (error) {
      addToast(
        error.response?.data?.message || "Unable to delete account",
        "error",
      );
      setIsDeleting(false);
    }
  };

  const closeDeleteModal = () => {
    if (isDeleting) return;
    setDeleteOpen(false);
    setDeleteConfirmText("");
  };

  const handleStartTour = () => {
    navigate("/dashboard");
    startTour();
    addToast("Starting interactive walkthrough", "info");
  };

  return (
    <div className="mx-auto w-full max-w-4xl space-y-8 font-['Outfit'] text-[#3B2F2F]">
      <header className="flex flex-col justify-between gap-4 border-b border-[#E7DCCF] pb-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#D97706]/20 bg-[#D97706]/10 text-[#D97706]">
              <Sliders size={19} aria-hidden="true" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-[#3B2F2F] lg:text-3xl">
              Settings
            </h1>
          </div>
          <p className="mt-1 text-sm text-[#3B2F2F]/70">
            Configure your Pomodoro cadence, audio cues, and study preferences.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7DCCF] bg-[#FFFCF7] px-3.5 py-2 text-xs font-semibold text-[#3B2F2F]/80 transition-all hover:bg-[#E7DCCF]/40 hover:text-[#3B2F2F] active:scale-95"
          >
            <RotateCcw size={14} aria-hidden="true" />
            Reset Defaults
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!isDirty || isLoading}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold shadow-sm transition-all ${
              isDirty && !isLoading
                ? "bg-[#D97706] text-white shadow-[#D97706]/20 hover:bg-[#B45309] active:scale-95"
                : "cursor-not-allowed bg-[#E7DCCF]/60 text-[#3B2F2F]/40"
            }`}
          >
            {isLoading ? (
              <Loader2 size={14} className="animate-spin" aria-hidden="true" />
            ) : (
              <Save size={14} aria-hidden="true" />
            )}
            {isLoading ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </header>

      <div className="overflow-hidden rounded-3xl border border-[#E7DCCF] bg-[#FFFCF7] shadow-warm">
        <section className="space-y-6 p-6 lg:p-8">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2.5">
              <Clock size={20} className="text-[#D97706]" aria-hidden="true" />
              <h2 className="text-lg font-bold text-[#3B2F2F]">
                Pomodoro Cadence
              </h2>
            </div>
            <span className="w-fit rounded-lg border border-[#E7DCCF] bg-[#FFF8F0] px-2.5 py-1 font-['JetBrains_Mono'] text-xs tabular-nums text-[#3B2F2F]/70">
              Total Cycle: {cycleMinutes}m
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <DurationCard
              label="Focus Time"
              icon={Target}
              value={settings.focusDuration}
              min={5}
              max={120}
              step={5}
              onChange={(value) => updateSetting("focusDuration", value)}
              presets={[25, 45, 60]}
              activeClass="border-[#D97706] bg-[#D97706] font-bold text-white"
            />

            <DurationCard
              label="Short Break"
              icon={Coffee}
              value={settings.shortBreakDuration}
              min={1}
              max={30}
              step={1}
              onChange={(value) => updateSetting("shortBreakDuration", value)}
              presets={[3, 5, 10]}
              activeClass="border-[#65A30D] bg-[#65A30D] font-bold text-white"
            />

            <DurationCard
              label="Long Break"
              icon={SunMedium}
              value={settings.longBreakDuration}
              min={5}
              max={60}
              step={5}
              onChange={(value) => updateSetting("longBreakDuration", value)}
            >
              <div className="flex items-center justify-between px-1 pt-1 text-[11px] text-[#3B2F2F]/70">
                <span>Every</span>
                <div className="flex items-center gap-1 font-['JetBrains_Mono'] font-bold text-[#3B2F2F]">
                  <button
                    type="button"
                    onClick={() =>
                      updateSetting(
                        "sessionsBeforeLongBreak",
                        Math.max(2, settings.sessionsBeforeLongBreak - 1),
                      )
                    }
                    aria-label="Fewer rounds before a long break"
                    className="rounded border border-[#E7DCCF] bg-[#FFFCF7] px-1.5 py-0.5 transition-colors hover:bg-[#E7DCCF]/40 active:scale-95"
                  >
                    -
                  </button>
                  <span>{settings.sessionsBeforeLongBreak}</span>
                  <button
                    type="button"
                    onClick={() =>
                      updateSetting(
                        "sessionsBeforeLongBreak",
                        Math.min(8, settings.sessionsBeforeLongBreak + 1),
                      )
                    }
                    aria-label="More rounds before a long break"
                    className="rounded border border-[#E7DCCF] bg-[#FFFCF7] px-1.5 py-0.5 transition-colors hover:bg-[#E7DCCF]/40 active:scale-95"
                  >
                    +
                  </button>
                  <span>rounds</span>
                </div>
              </div>
            </DurationCard>
          </div>

          <div className="space-y-2.5 rounded-2xl border border-[#E7DCCF]/80 bg-[#FFF8F0]/70 p-4">
            <div className="flex flex-col justify-between gap-2 text-xs font-medium text-[#3B2F2F]/80 sm:flex-row sm:items-center">
              <span className="flex items-center gap-1.5">
                <Sparkles
                  size={14}
                  className="text-[#D97706]"
                  aria-hidden="true"
                />
                Active Loop Breakdown
              </span>
              <span className="font-['JetBrains_Mono'] text-[11px] tabular-nums">
                {settings.focusDuration}m focus →{" "}
                {settings.shortBreakDuration}m break (×
                {settings.sessionsBeforeLongBreak}) →{" "}
                {settings.longBreakDuration}m rest
              </span>
            </div>

            <div className="flex h-3 w-full items-center gap-1.5 overflow-hidden rounded-full bg-[#E7DCCF]/40 p-0.5">
              {Array.from({
                length: settings.sessionsBeforeLongBreak,
              }).map((_, index) => (
                <Fragment key={index}>
                  <div
                    style={{ flex: settings.focusDuration }}
                    className="h-full rounded-full bg-[#D97706] transition-all"
                    title={`Session ${index + 1}: ${settings.focusDuration}m focus`}
                  />
                  {index < settings.sessionsBeforeLongBreak - 1 ? (
                    <div
                      style={{ flex: settings.shortBreakDuration }}
                      className="h-full rounded-full bg-[#65A30D] transition-all"
                      title={`Short break: ${settings.shortBreakDuration}m`}
                    />
                  ) : (
                    <div
                      style={{ flex: settings.longBreakDuration }}
                      className="h-full rounded-full bg-[#0284C7] transition-all"
                      title={`Long break: ${settings.longBreakDuration}m`}
                    />
                  )}
                </Fragment>
              ))}
            </div>
          </div>
        </section>

        <section className="space-y-6 border-t border-[#E7DCCF] p-6 lg:p-8">
          <div className="flex items-center gap-2.5">
            <Volume2 size={20} className="text-[#D97706]" aria-hidden="true" />
            <h2 className="text-lg font-bold text-[#3B2F2F]">
              Audio Feedback
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4 rounded-2xl border border-[#E7DCCF] bg-[#FFF8F0] p-3.5">
                <div className="space-y-0.5">
                  <p className="text-sm font-bold text-[#3B2F2F]">
                    Enable Sound Effects
                  </p>
                  <p className="text-xs text-[#3B2F2F]/60">
                    Cues for session completion and XP awards
                  </p>
                </div>
                <label className="relative inline-flex cursor-pointer items-center">
                  <input
                    type="checkbox"
                    checked={settings.soundEnabled}
                    onChange={(event) =>
                      updateSetting("soundEnabled", event.target.checked)
                    }
                    className="peer sr-only"
                  />
                  <span className="h-6 w-11 rounded-full bg-[#E7DCCF] transition-colors after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-[#E7DCCF] after:bg-white after:transition-all peer-checked:bg-[#D97706] peer-checked:after:translate-x-full peer-checked:after:border-white peer-focus:outline-none" />
                </label>
              </div>

              <div
                className={`space-y-2 rounded-2xl border border-[#E7DCCF] bg-[#FFF8F0] p-3.5 transition-opacity ${
                  settings.soundEnabled
                    ? "opacity-100"
                    : "pointer-events-none opacity-40"
                }`}
              >
                <div className="flex justify-between text-xs font-semibold text-[#3B2F2F]/80">
                  <span>Master Sound Volume</span>
                  <span className="font-['JetBrains_Mono'] tabular-nums">
                    {Math.round(settings.soundVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={settings.soundVolume}
                  onChange={(event) =>
                    updateSetting(
                      "soundVolume",
                      Number.parseFloat(event.target.value),
                    )
                  }
                  className="w-full cursor-pointer accent-[#D97706]"
                />
              </div>
            </div>

            <div
              className={`space-y-2 transition-opacity ${
                settings.soundEnabled
                  ? "opacity-100"
                  : "pointer-events-none opacity-40"
              }`}
            >
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#3B2F2F]/60">
                Timer Chime Style
              </p>
              {CHIME_THEMES.map((theme) => (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => updateSetting("soundTheme", theme.id)}
                  className={`flex w-full items-center justify-between rounded-xl border p-3 text-left transition-all active:scale-[0.99] ${
                    settings.soundTheme === theme.id
                      ? "border-[#D97706] bg-[#FFF8F0] shadow-sm"
                      : "border-[#E7DCCF] bg-[#FFFCF7] hover:bg-[#FFF8F0]/50"
                  }`}
                >
                  <div>
                    <p className="text-xs font-bold text-[#3B2F2F]">
                      {theme.title}
                    </p>
                    <p className="text-[11px] text-[#3B2F2F]/60">
                      {theme.description}
                    </p>
                  </div>
                  {settings.soundTheme === theme.id ? (
                    <CheckCircle2
                      size={16}
                      className="shrink-0 text-[#D97706]"
                      aria-hidden="true"
                    />
                  ) : null}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="space-y-6 border-t border-[#E7DCCF] p-6 lg:p-8">
          <div className="flex items-center gap-2.5">
            <Target size={20} className="text-[#D97706]" aria-hidden="true" />
            <h2 className="text-lg font-bold text-[#3B2F2F]">
              App Experience & Study Target
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="flex items-center justify-between gap-4 rounded-2xl border border-[#E7DCCF] bg-[#FFF8F0] p-4">
              <div>
                <p className="text-sm font-bold text-[#3B2F2F]">
                  Daily Study Goal
                </p>
                <p className="text-xs text-[#3B2F2F]/60">
                  Set your target focused hours for each day.
                </p>
              </div>
              <div className="flex items-center gap-1.5 font-['JetBrains_Mono']">
                <button
                  type="button"
                  onClick={() =>
                    updateSetting(
                      "dailyGoalHours",
                      Math.max(1, settings.dailyGoalHours - 0.5),
                    )
                  }
                  aria-label="Decrease daily study goal"
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#E7DCCF] bg-[#FFFCF7] text-xs font-bold transition-colors hover:bg-[#E7DCCF]/40 active:scale-90"
                >
                  -
                </button>
                <span className="w-12 text-center text-base font-bold tabular-nums text-[#3B2F2F]">
                  {settings.dailyGoalHours}h
                </span>
                <button
                  type="button"
                  onClick={() =>
                    updateSetting(
                      "dailyGoalHours",
                      Math.min(12, settings.dailyGoalHours + 0.5),
                    )
                  }
                  aria-label="Increase daily study goal"
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#E7DCCF] bg-[#FFFCF7] text-xs font-bold transition-colors hover:bg-[#E7DCCF]/40 active:scale-90"
                >
                  +
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 rounded-2xl border border-[#E7DCCF] bg-[#FFF8F0] p-4">
              <div>
                <p className="text-sm font-bold text-[#3B2F2F]">
                  Interactive Guide
                </p>
                <p className="text-xs text-[#3B2F2F]/60">
                  Need a refresher on StudyMitra features?
                </p>
              </div>
              <button
                type="button"
                onClick={handleStartTour}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#E7DCCF] bg-[#FFFCF7] px-3 py-1.5 text-xs font-semibold text-[#3B2F2F] transition-all hover:bg-[#E7DCCF]/40 active:scale-95"
              >
                <HelpCircle
                  size={14}
                  className="text-[#D97706]"
                  aria-hidden="true"
                />
                Launch Tour
              </button>
            </div>
          </div>
        </section>

        <section className="space-y-6 border-t border-[#E7DCCF] bg-red-50/20 p-6 lg:p-8">
          <div className="flex items-center gap-2.5">
            <ShieldAlert
              size={20}
              className="text-[#EF4444]"
              aria-hidden="true"
            />
            <h2 className="text-lg font-bold text-[#3B2F2F]">
              Data Vault & Danger Zone
            </h2>
          </div>

          <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-red-200 bg-[#FFFCF7] p-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-bold text-[#3B2F2F]">
                Export Academic Records
              </p>
              <p className="text-xs text-[#3B2F2F]/60">
                Download your profile, preferences, and recent study sessions as
                JSON.
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportData}
              disabled={isExporting}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#E7DCCF] bg-[#FFF8F0] px-3.5 py-2 text-xs font-semibold text-[#3B2F2F] transition-all hover:bg-[#E7DCCF]/40 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isExporting ? (
                <Loader2
                  size={14}
                  className="animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Download
                  size={14}
                  className="text-[#D97706]"
                  aria-hidden="true"
                />
              )}
              {isExporting ? "Exporting..." : "Export Data"}
            </button>
          </div>

          <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-red-200 bg-red-50/60 p-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-bold text-[#EF4444]">Delete Account</p>
              <p className="text-xs text-[#3B2F2F]/70">
                Permanently delete your account, earned achievements, study
                streak, and notes. This cannot be undone.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDeleteOpen(true)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#EF4444] px-4 py-2 text-xs font-bold text-white shadow-sm shadow-red-200 transition-all hover:bg-[#DC2626] active:scale-95"
            >
              <Trash2 size={14} aria-hidden="true" />
              Delete Account
            </button>
          </div>
        </section>
      </div>

      <Modal
        isOpen={deleteOpen}
        onClose={closeDeleteModal}
        title="Delete Account"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-red-100 text-[#EF4444]">
              <AlertTriangle size={20} aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#3B2F2F]">
                Delete your account permanently?
              </p>
              <p className="mt-1 text-xs leading-5 text-[#3B2F2F]/70">
                All study logs, level{" "}
                <span className="font-['JetBrains_Mono'] font-bold text-[#D97706]">
                  {user?.level || 1}
                </span>{" "}
                progress, achievements, and notes will be removed immediately.
              </p>
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-[#3B2F2F]/80">
              Type your full name{" "}
              <span className="font-['JetBrains_Mono'] text-[#D97706]">
                "{user?.name}"
              </span>{" "}
              to confirm:
            </label>
            <input
              type="text"
              value={deleteConfirmText}
              onChange={(event) => setDeleteConfirmText(event.target.value)}
              placeholder={user?.name}
              className="mt-2 w-full rounded-xl border border-[#E7DCCF] bg-[#FFF8F0] px-3.5 py-2.5 text-sm text-[#3B2F2F] outline-none focus:border-[#EF4444]"
            />
          </div>

          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              onClick={closeDeleteModal}
              disabled={isDeleting}
              className="flex-1 rounded-xl border border-[#E7DCCF] py-2.5 text-xs font-bold text-[#3B2F2F] transition-all hover:bg-[#E7DCCF]/40 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDeleteAccount}
              disabled={deleteConfirmText !== user?.name || isDeleting}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#EF4444] py-2.5 text-xs font-bold text-white shadow-sm transition-all hover:bg-[#DC2626] active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isDeleting ? (
                <Loader2
                  size={14}
                  className="animate-spin"
                  aria-hidden="true"
                />
              ) : null}
              {isDeleting ? "Deleting..." : "Confirm Delete"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default Settings;
