import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  BookOpen,
  Check,
  ChevronDown,
  Flame,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import SessionSummaryModal from './SessionSummaryModal.jsx';
import ContextSelectModal from './ContextSelectModal.jsx';
import useTimerStore from '../../stores/timerStore.js';
import useChapterStore from '../../stores/chapterStore.js';
import useToastStore from '../../stores/toastStore.js';
import useSettingsStore from '../../stores/settingsStore.js';
import useUserStore from '../../stores/userStore.js';
import api from '../../utils/api.js';
import { playSound } from '../../utils/sounds.js';
import useGroupPresence from '../../hooks/useGroupPresence.js';

const MODES = [
  { id: 'pomodoro', label: 'Pomodoro' },
  { id: 'shortBreak', label: 'Short Break' },
  { id: 'longBreak', label: 'Long Break' },
];

const PRESETS = [15, 25, 45, 60];
const MIN_XP_SECONDS = 60;

function formatClock(value) {
  const total = Math.max(0, Math.floor(Number(value) || 0));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function getErrorMessage(error, fallback) {
  return error?.response?.data?.message || error?.message || fallback;
}

function EnhancedTimer() {
  const [subjects, setSubjects] = useState([]);
  const [isLoadingSubjects, setIsLoadingSubjects] = useState(true);
  const [isContextModalOpen, setIsContextModalOpen] = useState(false);
  const location = useLocation();
  const boundGroupId = location.state?.boundGroupId || null;
  const autoSelect = location.state?.autoSelect || null;
  const hasAppliedAutoSelect = useRef(false);

  const addToast = useToastStore((state) => state.addToast);
  const settings = useSettingsStore((state) => state.settings);
  const toggleSound = useSettingsStore((state) => state.toggleSound);
  const soundEnabled = settings.soundEnabled;
  const user = useUserStore((state) => state.user);
  const fetchUser = useUserStore((state) => state.fetchUser);

  const mode = useTimerStore((state) => state.mode);
  const durationMinutes = useTimerStore((state) => state.durationMinutes);
  const remainingSeconds = useTimerStore((state) => state.remainingSeconds);
  const elapsedSeconds = useTimerStore((state) => state.elapsedSeconds);
  const totalSeconds = useTimerStore((state) => state.totalSeconds);
  const isActive = useTimerStore((state) => state.isActive);
  const isPaused = useTimerStore((state) => state.isPaused);
  const pauseCount = useTimerStore((state) => state.pauseCount);
  const selectedSubject = useTimerStore((state) => state.selectedSubject);
  const selectedChapter = useTimerStore((state) => state.selectedChapter);
  const selectedTask = useTimerStore((state) => state.selectedTask);
  const showSummaryModal = useTimerStore((state) => state.showSummaryModal);
  const lastSessionSummary = useTimerStore((state) => state.lastSessionSummary);
  const isCompleting = useTimerStore((state) => state.isCompleting);

  const setMode = useTimerStore((state) => state.setMode);
  const setCustomDuration = useTimerStore((state) => state.setCustomDuration);
  const startTimer = useTimerStore((state) => state.startTimer);
  const pauseTimer = useTimerStore((state) => state.pauseTimer);
  const resumeTimer = useTimerStore((state) => state.resumeTimer);
  const extendTimer = useTimerStore((state) => state.extendTimer);
  const setContext = useTimerStore((state) => state.setContext);
  const resetTimer = useTimerStore((state) => state.resetTimer);
  const completeSession = useTimerStore((state) => state.completeSession);
  const closeSummaryModal = useTimerStore((state) => state.closeSummaryModal);

  const isBusy = isActive || isPaused || isCompleting;
  const isIdle = !isActive && !isPaused;

  const selectedSubjectId = selectedSubject?._id || null;

  useEffect(() => {
    if (!autoSelect?.subject?._id || hasAppliedAutoSelect.current) return;

    hasAppliedAutoSelect.current = true;

    if (isActive || isPaused) {
      addToast('Finish or cancel the current session first', 'info');
      return;
    }

    setContext({
      subject: autoSelect.subject,
      chapter: autoSelect.chapter || null,
      task: null,
    });
  }, [addToast, autoSelect, isActive, isPaused, setContext]);

  useEffect(() => {
    let cancelled = false;

    const loadSubjects = async () => {
      try {
        const { data } = await api.get('/api/subjects');
        if (!cancelled) setSubjects(data.subjects || []);
      } catch (error) {
        if (!cancelled) {
          addToast(getErrorMessage(error, 'Unable to load subjects'), 'error');
        }
      } finally {
        if (!cancelled) setIsLoadingSubjects(false);
      }
    };

    void loadSubjects();
    return () => {
      cancelled = true;
    };
  }, [addToast]);

  const activeSubject = useMemo(
    () => subjects.find((subject) => subject._id === selectedSubjectId) || selectedSubject,
    [selectedSubject, selectedSubjectId, subjects],
  );

  useGroupPresence({
    groupId: boundGroupId,
    isActive,
    isPaused,
    mode,
    remainingSeconds,
    totalSeconds,
    subjectName: activeSubject?.name || '',
  });

  const progressPercent =
    totalSeconds > 0
      ? Math.min(100, Math.max(0, ((totalSeconds - remainingSeconds) / totalSeconds) * 100))
      : 0;

  const handleModeChange = (nextMode) => {
    if (isBusy) {
      addToast('Finish or cancel the current session first', 'info');
      return;
    }
    setMode(nextMode, settings);
  };

  const handleStart = () => {
    startTimer();
    playSound('timerStart', soundEnabled);
  };

  const handlePause = () => {
    pauseTimer();
    playSound('timerPause', soundEnabled);
  };

  const handleResume = () => {
    resumeTimer();
    playSound('timerStart', soundEnabled);
  };

  const handleCancel = () => {
    resetTimer();
    playSound('timerPause', soundEnabled);
  };

  const handleFinishEarly = async () => {
    if (elapsedSeconds < MIN_XP_SECONDS) {
      addToast('Study for at least 1 minute to earn XP', 'error');
      return;
    }
    await completeSession();
  };

  const handleContextConfirm = (context) => {
    setContext(context);
  };

  const handleContinue = async (markChapterCompleted) => {
    const summary = lastSessionSummary;

    if (markChapterCompleted && summary?.chapter?._id) {
      try {
        const earnedXp = await useChapterStore
          .getState()
          .updateStatus(summary.chapter._id, 'completed');

        if (earnedXp > 0) {
          addToast(`+${earnedXp} XP! Chapter completed`, 'xp');
          playSound('xpEarned', soundEnabled);
        } else {
          addToast('Chapter was already completed', 'info');
        }
        void fetchUser();
      } catch (error) {
        addToast(getErrorMessage(error, 'Unable to complete chapter'), 'error');
      }
    }

    closeSummaryModal();
    setMode('pomodoro', settings);
  };

  return (
    <div className="mx-auto w-full max-w-2xl">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#3B2F2F]">Study Timer</h1>
          <p className="mt-1 text-sm text-[#3B2F2F]/60">
            Stay focused, track every minute, and earn XP.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <span className="flex items-center gap-1.5 rounded-xl border border-[#FDE68A] bg-[#FEF3C7] px-3 py-1.5 text-xs font-bold text-[#D97706]">
            <Flame size={14} aria-hidden="true" />
            <span className="font-['JetBrains_Mono'] tabular-nums">
              {user?.currentStreak || 0}
            </span>
            <span>day streak</span>
          </span>

          <button
            type="button"
            onClick={toggleSound}
            aria-label={soundEnabled ? 'Mute sounds' : 'Unmute sounds'}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#E7DCCF] bg-[#FFFCF7] text-[#3B2F2F]/60 transition-colors hover:border-[#D97706]/40 hover:text-[#D97706] active:scale-95"
          >
            {soundEnabled ? (
              <Volume2 size={16} aria-hidden="true" />
            ) : (
              <VolumeX size={16} aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      <section
        data-tour="timer-card"
        className="mt-4 flex flex-col items-center rounded-3xl border border-[#E7DCCF] bg-[#FFFCF7] p-8 shadow-xs sm:p-10"
      >
        <button
          type="button"
          onClick={() => setIsContextModalOpen(true)}
          disabled={isBusy}
          className="group mb-6 flex w-full max-w-full items-center gap-2 rounded-2xl border border-[#E7DCCF] bg-[#FFF8F0] px-4 py-2 text-xs font-semibold text-[#3B2F2F] shadow-2xs transition-all hover:border-[#D97706]/40 active:scale-95 disabled:cursor-not-allowed disabled:opacity-75 sm:w-auto"
        >
          <BookOpen className="h-4 w-4 shrink-0 text-[#D97706]" aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate text-left sm:max-w-[360px]">
            {selectedSubject ? (
              <>
                <strong className="text-[#3B2F2F]">{selectedSubject.name}</strong>
                {selectedChapter ? (
                  <span className="text-[#3B2F2F]/60">
                    {' '}
                    › Ch. {selectedChapter.chapterNumber} {selectedChapter.title}
                  </span>
                ) : null}
                {selectedTask ? (
                  <span className="text-[#D97706]"> • {selectedTask.title}</span>
                ) : null}
              </>
            ) : (
              <span className="text-[#3B2F2F]/60">
                Click to select Subject &amp; Chapter (Optional)
              </span>
            )}
          </span>
          <ChevronDown
            className="h-3.5 w-3.5 shrink-0 text-[#3B2F2F]/40 transition-colors group-hover:text-[#D97706]"
            aria-hidden="true"
          />
        </button>

        <div className="inline-flex max-w-full overflow-x-auto rounded-2xl border border-[#E7DCCF] bg-[#FFF8F0] p-1">
          {MODES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleModeChange(item.id)}
              disabled={isBusy}
              className={`whitespace-nowrap rounded-xl px-4 py-1.5 text-xs transition-all active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 ${
                mode === item.id
                  ? 'bg-[#3B2F2F] font-bold text-[#FFF8F0] shadow-xs'
                  : 'font-medium text-[#3B2F2F]/60 hover:text-[#3B2F2F]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <p className="my-4 select-none font-['JetBrains_Mono'] text-7xl font-bold tabular-nums tracking-tight text-[#3B2F2F] sm:text-8xl">
          {formatClock(remainingSeconds)}
        </p>

        {isIdle ? (
          <p className="font-['JetBrains_Mono'] text-xs tabular-nums text-[#3B2F2F]/50">
            Target:{' '}
            <span className="font-['JetBrains_Mono'] tabular-nums">
              {durationMinutes}m
            </span>{' '}
            {mode === 'pomodoro'
              ? `focus session (+${durationMinutes * 10} XP)`
              : `${mode === 'shortBreak' ? 'short' : 'long'} break`}
          </p>
        ) : (
          <div className="inline-flex items-center gap-2 rounded-full border border-[#E7DCCF] bg-[#FFF8F0] px-3 py-1 font-['JetBrains_Mono'] text-xs tabular-nums text-[#3B2F2F]/70">
            <span>
              Elapsed:{' '}
              <span className="font-['JetBrains_Mono'] tabular-nums">
                {formatClock(elapsedSeconds)}
              </span>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Pauses:{' '}
              <span className="font-['JetBrains_Mono'] tabular-nums">{pauseCount}</span>
            </span>
          </div>
        )}

        <div className="my-4 h-2 w-full max-w-md overflow-hidden rounded-full bg-[#E7DCCF]/50">
          <div
            className="h-full rounded-full bg-[#D97706] transition-all duration-1000"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {isIdle ? (
          <div className="flex flex-col items-center">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#3B2F2F]/40">
              Session Length
            </p>

            <div className="flex flex-wrap justify-center gap-2">
              {PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setCustomDuration(preset)}
                  className={`rounded-xl border px-4 py-1.5 font-['JetBrains_Mono'] text-xs font-bold tabular-nums transition-colors active:scale-95 ${
                    durationMinutes === preset
                      ? 'border-[#FDE68A] bg-[#FEF3C7] text-[#D97706]'
                      : 'border-[#E7DCCF] bg-[#FFF8F0] text-[#3B2F2F]/70 hover:border-[#D97706]/40'
                  }`}
                >
                  {preset}m
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleStart}
              disabled={isCompleting}
              className="mt-4 flex items-center gap-2 rounded-2xl bg-[#D97706] px-10 py-3.5 text-base font-bold text-white shadow-md transition-all hover:bg-[#B45309] active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Play size={18} fill="currentColor" aria-hidden="true" />
              {mode === 'pomodoro' ? 'Start Focus' : 'Start Break'}
            </button>
          </div>
        ) : isActive ? (
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={handlePause}
              className="flex items-center gap-2 rounded-2xl border border-[#E7DCCF] bg-[#FFF8F0] px-6 py-3 text-sm font-bold text-[#3B2F2F] transition-colors hover:bg-[#E7DCCF]/40 active:scale-95"
            >
              <Pause size={18} aria-hidden="true" />
              Pause
            </button>
            <button
              type="button"
              onClick={() => extendTimer(5)}
              className="flex items-center gap-1 rounded-2xl border border-[#E7DCCF] bg-[#FFF8F0] px-4 py-3 font-['JetBrains_Mono'] text-xs font-bold tabular-nums text-[#3B2F2F] transition-colors hover:bg-[#E7DCCF]/40 active:scale-95"
            >
              <Plus size={15} aria-hidden="true" />
              +5m
            </button>
            <button
              type="button"
              onClick={handleFinishEarly}
              disabled={isCompleting}
              className="flex items-center gap-2 rounded-2xl bg-[#65A30D] px-6 py-3 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#4D7C0F] active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Check size={18} aria-hidden="true" />
              {isCompleting ? 'Saving...' : 'Finish Early'}
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={handleResume}
              className="flex items-center gap-2 rounded-2xl bg-[#65A30D] px-8 py-3.5 text-base font-bold text-white shadow-sm transition-colors hover:bg-[#4D7C0F] active:scale-95"
            >
              <Play size={18} fill="currentColor" aria-hidden="true" />
              Resume
            </button>
            <button
              type="button"
              onClick={handleCancel}
              className="flex items-center gap-2 rounded-2xl px-4 py-3 text-xs font-semibold text-[#EF4444] transition-colors hover:bg-[#FEE2E2]/50 active:scale-95"
            >
              <RotateCcw size={15} aria-hidden="true" />
              Cancel / Reset
            </button>
          </div>
        )}
      </section>

      {!isLoadingSubjects && subjects.length === 0 ? (
        <p className="mt-4 text-center text-sm text-[#3B2F2F]/60">
          No subjects yet.{' '}
          <Link
            to="/subjects"
            className="font-semibold text-[#B45309] hover:text-[#3B2F2F] active:scale-95"
          >
            Add a subject
          </Link>{' '}
          to start a session.
        </p>
      ) : null}

      {isContextModalOpen ? (
        <ContextSelectModal
          subjects={subjects}
          isLoadingSubjects={isLoadingSubjects}
          initialContext={{
            subject: selectedSubject,
            chapter: selectedChapter,
            task: selectedTask,
          }}
          onConfirm={handleContextConfirm}
          onClose={() => setIsContextModalOpen(false)}
        />
      ) : null}

      {showSummaryModal ? (
        <SessionSummaryModal summary={lastSessionSummary} onContinue={handleContinue} />
      ) : null}
    </div>
  );
}

export default EnhancedTimer;
