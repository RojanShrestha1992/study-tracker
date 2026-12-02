import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  BookOpen,
  Check,
  CheckSquare,
  Clock,
  Flame,
  Layers,
  Pause,
  Play,
  Plus,
  RotateCcw,
} from 'lucide-react';
import SessionSummaryModal from './SessionSummaryModal.jsx';
import useTimerStore from '../../stores/timerStore.js';
import useChapterStore from '../../stores/chapterStore.js';
import useToastStore from '../../stores/toastStore.js';
import useSoundStore from '../../stores/soundStore.js';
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
  const [chapters, setChapters] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loadedSubjectId, setLoadedSubjectId] = useState(null);
  const [isLoadingSubjects, setIsLoadingSubjects] = useState(true);
  const location = useLocation();
  const boundGroupId = location.state?.boundGroupId || null;

  const addToast = useToastStore((state) => state.addToast);
  const soundEnabled = useSoundStore((state) => state.soundEnabled);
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

  const selectedSubjectId = selectedSubject?._id || null;
  const isBusy = isActive || isPaused || isCompleting;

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

  useEffect(() => {
    if (!selectedSubjectId) return undefined;
    let cancelled = false;

    const loadContext = async () => {
      try {
        const [chapterResponse, taskResponse] = await Promise.all([
          api.get(`/api/chapters/subject/${selectedSubjectId}`),
          api.get(`/api/tasks?subjectId=${encodeURIComponent(selectedSubjectId)}`),
        ]);

        if (!cancelled) {
          setChapters(chapterResponse.data.chapters || []);
          setTasks(taskResponse.data.tasks || []);
          setLoadedSubjectId(selectedSubjectId);
        }
      } catch (error) {
        if (!cancelled) {
          addToast(getErrorMessage(error, 'Unable to load chapter context'), 'error');
        }
      }
    };

    void loadContext();
    return () => {
      cancelled = true;
    };
  }, [addToast, selectedSubjectId]);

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

  const chapterOptions = useMemo(
    () => (selectedSubjectId === loadedSubjectId ? chapters : []),
    [chapters, loadedSubjectId, selectedSubjectId],
  );

  const taskOptions = useMemo(
    () => (selectedSubjectId === loadedSubjectId ? tasks : []),
    [loadedSubjectId, selectedSubjectId, tasks],
  );

  const progressPercent =
    totalSeconds > 0
      ? Math.min(100, Math.max(0, (elapsedSeconds / totalSeconds) * 100))
      : 0;

  const handleModeChange = (nextMode) => {
    if (isBusy) {
      addToast('Finish or cancel the current session first', 'info');
      return;
    }
    setMode(nextMode, user?.settings);
  };

  const handleSubjectChange = (event) => {
    const nextSubject =
      subjects.find((subject) => subject._id === event.target.value) || null;
    setContext({ subject: nextSubject, chapter: null, task: null });
  };

  const handleChapterChange = (event) => {
    const nextChapter =
      chapterOptions.find((chapter) => chapter._id === event.target.value) || null;
    setContext({ chapter: nextChapter });
  };

  const handleTaskChange = (event) => {
    const nextTask =
      taskOptions.find((task) => task._id === event.target.value) || null;
    setContext({ task: nextTask });
  };

  const handleStart = () => {
    if (!selectedSubjectId) {
      addToast('Select a subject first', 'error');
      return;
    }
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
    setMode('pomodoro');
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 rounded-3xl border border-[#E7DCCF] bg-[#FFFCF7] p-6 shadow-warm md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-3xl font-bold text-[#3B2F2F]">
            <Clock size={30} className="text-[#D97706]" aria-hidden="true" />
            Study Timer
          </h1>
          <p className="mt-1 text-[#7C6A5D]">
            Stay focused, track every minute, and earn XP as you go.
          </p>
        </div>
        <span className="inline-flex items-center gap-2 self-start rounded-full bg-[#FFF1D6] px-4 py-2 text-sm font-semibold text-[#B45309]">
          <Flame size={16} aria-hidden="true" />
          <span className="font-['JetBrains_Mono'] tabular-nums">
            {user?.currentStreak || 0}
          </span>
          day streak
        </span>
      </header>

      <section className="rounded-3xl border border-[#E7DCCF] bg-[#FFFCF7] p-5 shadow-warm">
        <div className="grid gap-4 md:grid-cols-3">
          <label className="block">
            <span className="mb-2 flex items-center gap-1.5 text-sm font-medium text-[#3B2F2F]">
              <BookOpen size={15} className="text-[#D97706]" aria-hidden="true" />
              Subject
            </span>
            <select
              value={selectedSubjectId || ''}
              onChange={handleSubjectChange}
              disabled={isBusy}
              className="w-full rounded-xl border border-[#E7DCCF] bg-[#FFF8F0] px-3 py-2 text-sm text-[#3B2F2F] outline-none focus:border-[#D97706] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <option value="">Select Subject</option>
              {subjects.map((subject) => (
                <option key={subject._id} value={subject._id}>
                  {subject.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-2 flex items-center gap-1.5 text-sm font-medium text-[#3B2F2F]">
              <Layers size={15} className="text-[#D97706]" aria-hidden="true" />
              Chapter
            </span>
            <select
              value={selectedChapter?._id || ''}
              onChange={handleChapterChange}
              disabled={isBusy || !selectedSubjectId}
              className="w-full rounded-xl border border-[#E7DCCF] bg-[#FFF8F0] px-3 py-2 text-sm text-[#3B2F2F] outline-none focus:border-[#D97706] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <option value="">Select Chapter (optional)</option>
              {chapterOptions.map((chapter) => (
                <option key={chapter._id} value={chapter._id}>
                  Ch. {chapter.chapterNumber} · {chapter.title}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-2 flex items-center gap-1.5 text-sm font-medium text-[#3B2F2F]">
              <CheckSquare size={15} className="text-[#D97706]" aria-hidden="true" />
              Task
            </span>
            <select
              value={selectedTask?._id || ''}
              onChange={handleTaskChange}
              disabled={isBusy || !selectedSubjectId}
              className="w-full rounded-xl border border-[#E7DCCF] bg-[#FFF8F0] px-3 py-2 text-sm text-[#3B2F2F] outline-none focus:border-[#D97706] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <option value="">Select Task (optional)</option>
              {taskOptions.map((task) => (
                <option key={task._id} value={task._id}>
                  {task.title}
                </option>
              ))}
            </select>
          </label>
        </div>

        {activeSubject ? (
          <p className="mt-4 text-xs text-[#7C6A5D]">
            Studying:{' '}
            <span className="font-semibold text-[#B45309]">
              {activeSubject.name}
            </span>
          </p>
        ) : null}

        {!isLoadingSubjects && subjects.length === 0 ? (
          <p className="mt-4 text-sm text-[#7C6A5D]">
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
      </section>

      <section
        data-tour="timer-card"
        className="rounded-3xl border border-[#E7DCCF] bg-[#FFFCF7] p-6 shadow-warm lg:p-8"
      >
        <div className="flex flex-wrap justify-center gap-2 rounded-2xl border border-[#E7DCCF] bg-[#FFFCF7] p-1.5">
          {MODES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleModeChange(item.id)}
              disabled={isBusy}
              className={`relative rounded-xl px-4 py-2 text-sm font-semibold transition-colors active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 ${
                mode === item.id
                  ? 'bg-[#FFFCF7] text-[#3B2F2F] after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full after:bg-[#D97706]'
                  : 'text-[#7C6A5D] hover:text-[#B45309]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="mt-10 text-center">
          <p className="font-['JetBrains_Mono'] text-6xl font-bold tabular-nums text-[#3B2F2F] sm:text-7xl">
            {formatClock(remainingSeconds)}
          </p>
          <div className="mt-4 inline-flex flex-wrap items-center justify-center gap-x-4 gap-y-1 rounded-full border border-[#E7DCCF] bg-[#FFF8F0] px-4 py-2 text-xs text-[#7C6A5D]">
            <span>
              Elapsed:{' '}
              <span className="font-['JetBrains_Mono'] font-semibold tabular-nums text-[#3B2F2F]">
                {formatClock(elapsedSeconds)}
              </span>
            </span>
            <span>
              Pauses:{' '}
              <span className="font-['JetBrains_Mono'] font-semibold tabular-nums text-[#3B2F2F]">
                {pauseCount}
              </span>
            </span>
          </div>
        </div>

        <div className="mt-8 h-2.5 w-full overflow-hidden rounded-full bg-[#E7DCCF]">
          <div
            className="h-full rounded-full bg-[#D97706] transition-all duration-1000"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {!isBusy ? (
          <div className="mt-8 text-center">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-[#7C6A5D]">
              Session Length
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setCustomDuration(preset)}
                  className={`rounded-full border px-4 py-1.5 font-['JetBrains_Mono'] text-sm font-semibold tabular-nums transition-colors active:scale-95 ${
                    durationMinutes === preset
                      ? 'border-[#D97706] bg-[#FFF1D6] text-[#B45309]'
                      : 'border-[#E7DCCF] bg-[#FFFCF7] text-[#7C6A5D] hover:border-[#D97706]'
                  }`}
                >
                  {preset}m
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="mt-8 flex flex-wrap justify-center gap-2">
            {[5, 10].map((minutes) => (
              <button
                key={minutes}
                type="button"
                onClick={() => extendTimer(minutes)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#E7DCCF] px-3 py-1.5 font-['JetBrains_Mono'] text-xs font-semibold tabular-nums text-[#7C6A5D] transition-colors hover:border-[#D97706] hover:text-[#B45309] active:scale-95"
              >
                <Plus size={13} aria-hidden="true" />
                {minutes} min
              </button>
            ))}
          </div>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          {!isActive && !isPaused ? (
            <button
              type="button"
              onClick={handleStart}
              disabled={isCompleting}
              className="inline-flex items-center gap-2 rounded-2xl bg-[#D97706] px-8 py-3.5 font-bold text-white shadow-md transition-colors hover:bg-[#B45309] active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Play size={19} aria-hidden="true" />
              {mode === 'pomodoro' ? 'Start Focus' : 'Start Break'}
            </button>
          ) : isActive ? (
            <>
              <button
                type="button"
                onClick={handlePause}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#E7DCCF] px-6 py-3 font-bold text-[#3B2F2F] transition-colors hover:bg-[#DCD0C0] active:scale-95"
              >
                <Pause size={18} aria-hidden="true" />
                Pause
              </button>
              <button
                type="button"
                onClick={handleFinishEarly}
                disabled={isCompleting}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#65A30D] px-6 py-3 font-bold text-white transition-colors hover:bg-[#15803D] active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Check size={18} aria-hidden="true" />
                {isCompleting ? 'Saving...' : 'Finish Early'}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={handleResume}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#65A30D] px-6 py-3 font-bold text-white transition-colors hover:bg-[#15803D] active:scale-95"
              >
                <Play size={18} aria-hidden="true" />
                Resume
              </button>
              <button
                type="button"
                onClick={handleCancel}
                className="inline-flex items-center gap-2 rounded-2xl border border-[#EF4444]/30 px-6 py-3 font-bold text-[#EF4444] transition-colors hover:bg-red-50 active:scale-95"
              >
                <RotateCcw size={18} aria-hidden="true" />
                Cancel Session
              </button>
            </>
          )}
        </div>

        {mode === 'pomodoro' && elapsedSeconds >= MIN_XP_SECONDS ? (
          <p className="mt-5 text-center text-sm font-medium text-[#15803D]">
            Current XP: +
            <span className="font-['JetBrains_Mono'] tabular-nums">
              {Math.floor(elapsedSeconds / 60) * 10}
            </span>
          </p>
        ) : null}
      </section>

      {showSummaryModal ? (
        <SessionSummaryModal summary={lastSessionSummary} onContinue={handleContinue} />
      ) : null}
    </div>
  );
}

export default EnhancedTimer;
