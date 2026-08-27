import { useEffect, useEffectEvent, useState } from "react";
import api from "../../utils/api.js";
import useToastStore from "../../stores/toastStore.js";
import useUserStore from "../../stores/userStore.js";
import useSoundStore from "../../stores/soundStore.js";
import { playSound } from "../../utils/sounds.js";
import IconSymbol from "../ui/IconSymbol.jsx";

function TimerTaskPanel({ subjectId, subjectName }) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [saving, setSaving] = useState(false);
  const addToast = useToastStore((state) => state.addToast);
  const soundEnabled = useSoundStore((state) => state.soundEnabled);

  const fetchTasks = async () => {
    if (!subjectId) {
      setTasks([]);
      return;
    }

    try {
      setLoading(true);
      const { data } = await api.get(
        `/api/tasks?subjectId=${encodeURIComponent(subjectId)}&status=pending`,
      );
      setTasks(Array.isArray(data.tasks) ? data.tasks : []);
    } catch (error) {
      addToast(
        error.response?.data?.message || "Unable to load subject tasks",
        "error",
      );
      setTasks([]);
    } finally {
      setLoading(false);
    }
  };

  const refreshTasks = useEffectEvent(() => {
    fetchTasks();
  });

  useEffect(() => {
    // Subject selection is the boundary for loading the pending checklist.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refreshTasks();
  }, [subjectId]);

  const handleCompleteTask = async (taskId) => {
    setTasks((current) => current.filter((task) => task._id !== taskId));

    try {
      const { data } = await api.put(`/api/tasks/${taskId}/complete`);
      playSound("xpEarned", soundEnabled);
      addToast(`+${data.xpEarned || 100} XP earned! Task completed`, "success");

      data.newlyUnlockedBadges?.forEach((badge) => {
        addToast(`${badge.name} unlocked!`, "badge");
      });

      await useUserStore.getState().fetchUser();
    } catch (error) {
      addToast(
        error.response?.data?.message || "Unable to complete task",
        "error",
      );
      await fetchTasks();
    }
  };

  const handleCreateTask = async (event) => {
    event.preventDefault();
    const title = newTaskTitle.trim();
    if (!title || saving || !subjectId) return;

    try {
      setSaving(true);
      const { data } = await api.post("/api/tasks", {
        subjectId,
        title,
      });
      if (data.task) setTasks((current) => [data.task, ...current]);
      setNewTaskTitle("");
      addToast("Quick task added", "success");
    } catch (error) {
      addToast(
        error.response?.data?.message || "Unable to add quick task",
        "error",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-sand bg-surface p-5 shadow-warm">
      <h2 className="text-lg font-bold text-espresso">
        <IconSymbol symbol="📝" size={20} /> Tasks for{" "}
        {subjectName || "this subject"}
      </h2>

      <div className="mt-4 min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
        {loading ? (
          <div className="space-y-2" aria-label="Loading tasks">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-10 animate-pulse rounded-xl bg-cream"
              />
            ))}
          </div>
        ) : tasks.length === 0 ? (
          <p className="rounded-xl border border-dashed border-sand bg-cream p-4 text-center text-sm text-warmgray">
            No pending tasks for this subject.
          </p>
        ) : (
          tasks.map((task) => (
            <div
              key={task._id}
              className="flex items-center gap-3 rounded-xl border border-sand/50 bg-cream p-2 transition-colors hover:bg-primary/5"
            >
              <button
                type="button"
                onClick={() => handleCompleteTask(task._id)}
                className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-sand hover:border-primary"
                aria-label={`Complete ${task.title}`}
              />
              <span className="min-w-0 flex-1 text-sm text-espresso">
                {task.title}
              </span>
            </div>
          ))
        )}
      </div>

      <form onSubmit={handleCreateTask} className="mt-4 flex gap-2">
        <input
          value={newTaskTitle}
          onChange={(event) => setNewTaskTitle(event.target.value)}
          placeholder="+ Add quick task..."
          aria-label="New quick task"
          className="w-full rounded-xl border border-sand bg-cream px-3 py-2 text-sm text-espresso focus:border-primary focus:outline-none"
          disabled={saving}
        />
        <button
          type="submit"
          className="rounded-xl bg-primary px-3 py-2 text-sm font-semibold text-white hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
          disabled={saving || !newTaskTitle.trim()}
        >
          Add
        </button>
      </form>
    </section>
  );
}

export default TimerTaskPanel;
