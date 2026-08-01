import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Button from "../components/ui/Button.jsx";
import CircularTimer from "../components/timer/CircularTimer.jsx";
import XPPopup from "../components/timer/XPPopup.jsx";
import QuestCard from "../components/timer/QuestCard.jsx";
import useTimerStore from "../stores/timerStore.js";
import useToastStore from "../stores/toastStore.js";
import useUserStore from "../stores/userStore.js";
import api from "../utils/api.js";

function PomodoroTimer() {
  const navigate = useNavigate();

  const addToast = useToastStore((state) => state.addToast);
  const user = useUserStore((state) => state.user);

  const mode = useTimerStore((state) => state.mode);
  const timeLeft = useTimerStore((state) => state.timeLeft);
  const isRunning = useTimerStore((state) => state.isRunning);
  const sessionCount = useTimerStore((state) => state.sessionCount);
  const selectedSubjectId = useTimerStore((state) => state.selectedSubjectId);

  const start = useTimerStore((state) => state.start);
  const pause = useTimerStore((state) => state.pause);
  const reset = useTimerStore((state) => state.reset);
  const setSubject = useTimerStore((state) => state.setSubject);
  const initTimer = useTimerStore((state) => state.initTimer);
  const lastSessionResult = useTimerStore((state) => state.lastSessionResult);
  const clearSessionResult = useTimerStore((state) => state.clearSessionResult);

  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);

  const totalTime = useMemo(() => {
    if (mode === "shortBreak") return (user?.settings?.shortBreak || 5) * 60;

    if (mode === "longBreak") return (user?.settings?.longBreak || 15) * 60;

    return (user?.settings?.workDuration || 25) * 60;
  }, [mode, user]);

  useEffect(() => {
    const loadSubjects = async () => {
      try {
        const { data } = await api.get("/api/subjects");
        setSubjects(data.subjects || []);
      } catch {
        addToast("Unable to load subjects", "error");
      }
    };

    loadSubjects();
  }, [addToast]);

  useEffect(() => {
    if (!user?.settings) return;

    initTimer(user.settings);

    const timer = window.setTimeout(() => {
      setLoading(false);
    }, 0);

    return () => window.clearTimeout(timer);
  }, [user, initTimer]);

  const handleStart = () => {
    if (!selectedSubjectId) {
      addToast("Select a subject first", "error");
      return;
    }

    start();
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-sand bg-surface p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-espresso">
              ⏱️ Pomodoro Timer
            </h1>

            <p className="mt-1 text-warmgray">
              Stay in flow and track your progress.
            </p>
          </div>

          <div className="rounded-full bg-cream px-4 py-2 font-semibold text-espresso">
            {mode === "focus"
              ? "Focus"
              : mode === "shortBreak"
                ? "Short Break"
                : "Long Break"}
          </div>
        </div>
      </div>

      {!loading && subjects.length === 0 ? (
        <div className="rounded-3xl border border-sand bg-surface p-10 text-center shadow-warm">
          <p className="text-warmgray">
            Add a subject first to begin tracking your sessions.
          </p>

          <Button className="mt-4" onClick={() => navigate("/subjects")}>
            Go to Subjects
          </Button>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          {/* Left */}
          <div className="rounded-3xl border border-sand bg-surface p-6 shadow-warm">
            <div className="relative flex items-center justify-center">
              <CircularTimer
                timeLeft={timeLeft}
                totalTime={totalTime}
                mode={mode}
              />
            </div>

            <div className="mt-6 text-center">
              <p className="text-sm text-warmgray">
                Session {sessionCount} of{" "}
                {user?.settings?.sessionsBeforeLongBreak || 4}
              </p>

              <div className="mt-4 flex flex-wrap justify-center gap-3">
                {!isRunning ? (
                  <Button onClick={handleStart} disabled={!selectedSubjectId}>
                    Start
                  </Button>
                ) : (
                  <Button variant="secondary" onClick={pause}>
                    Pause
                  </Button>
                )}

                <Button variant="ghost" onClick={() => reset(user?.settings)}>
                  Reset
                </Button>
              </div>
            </div>
          </div>

          {/* Right */}
          <div className="space-y-4 rounded-3xl border border-sand bg-surface p-6 shadow-warm">
            <div>
              <label className="mb-2 block text-sm text-warmgray">
                Subject
              </label>

              <select
                value={selectedSubjectId || ""}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full rounded-xl border border-sand bg-cream px-3 py-2 text-espresso"
              >
                <option value="">Select a subject</option>

                {subjects.map((subject) => (
                  <option key={subject._id} value={subject._id}>
                    {subject.name}
                  </option>
                ))}
              </select>
            </div>

            <QuestCard />
          </div>
        </div>
      )}

      {lastSessionResult && (
        <XPPopup data={lastSessionResult} onClose={clearSessionResult} />
      )}
    </div>
  );
}

export default PomodoroTimer;
