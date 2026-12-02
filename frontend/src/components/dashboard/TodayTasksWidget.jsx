import { Check, Sparkles, Target } from "lucide-react";
import { Link } from "react-router-dom";
import IconSymbol from "../ui/IconSymbol.jsx";

function TodayTasksWidget({ tasks, onComplete }) {
  const safe = Array.isArray(tasks) ? tasks.slice(0, 5) : [];

  return (
    <div className="rounded-2xl border border-[#E7DCCF] bg-[#FFFCF7] p-5 shadow-xs">
      <div className="flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-sm font-bold text-[#3B2F2F]">
          <Target className="h-4 w-4 text-[#D97706]" />
          Today&apos;s Tasks
        </h3>
        <Link
          to="/tasks"
          className="text-xs font-semibold text-[#D97706] hover:text-[#B45309] hover:underline"
        >
          View all
        </Link>
      </div>

      {safe.length === 0 ? (
        <div className="mt-3 flex items-center gap-3 rounded-xl border border-dashed border-[#E7DCCF] bg-[#FFF8F0] px-3 py-3">
          <Target className="h-5 w-5 text-[#3B2F2F]/30" />
          <p className="text-xs text-[#3B2F2F]/50">
            No pending tasks. You&apos;re all caught up.
          </p>
        </div>
      ) : (
        <div className="mt-3 space-y-2">
          {safe.map((task) => {
            const completed = task.status === "completed";

            return (
              <div
                key={task._id}
                className="flex items-center gap-3 rounded-xl border border-[#E7DCCF] bg-[#FFF8F0] p-2.5"
              >
                <button
                  type="button"
                  disabled={completed}
                  onClick={() => onComplete?.(task._id)}
                  aria-label={
                    completed ? "Task completed" : `Complete ${task.title}`
                  }
                  className={
                    completed
                      ? "flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#65A30D] opacity-80"
                      : "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-[#E7DCCF] transition-colors hover:border-[#D97706] active:scale-95"
                  }
                >
                  {completed ? <Check className="h-3.5 w-3.5 text-white" /> : null}
                </button>

                <div className="min-w-0 flex-1">
                  <p
                    className={`truncate text-sm ${
                      completed
                        ? "text-[#3B2F2F]/40 line-through"
                        : "font-medium text-[#3B2F2F]"
                    }`}
                  >
                    {task.title}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#3B2F2F]/50">
                    {task.subject?.icon ? (
                      <IconSymbol
                        symbol={task.subject.icon}
                        size={12}
                        style={{ color: task.subject?.color || undefined }}
                      />
                    ) : null}
                    <span className="truncate">
                      {task.subject?.name || "General"}
                    </span>
                  </p>
                </div>

                <span className="flex shrink-0 items-center gap-1 rounded-lg border border-[#FDE68A] bg-[#FEF3C7] px-2 py-1 font-['JetBrains_Mono'] text-[10px] font-bold tabular-nums text-[#D97706]">
                  <Sparkles className="h-3 w-3" />
                  +{task.xpReward ?? 100} XP
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default TodayTasksWidget;
