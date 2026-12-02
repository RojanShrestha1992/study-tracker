import { useState } from "react";
import { Calendar, Clock, Flame } from "lucide-react";

const LEVEL_COLORS = {
  0: "bg-[#E7DCCF]/40 border-[#E7DCCF]/60",
  1: "bg-[#FEF3C7] border-[#FDE68A]",
  2: "bg-[#FDE68A] border-[#FCD34D]",
  3: "bg-[#D97706] border-[#B45309]",
  4: "bg-[#92400E] border-[#78350F]",
};

const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function formatDate(dateStr) {
  const date = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateStr;

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function StudyHeatmap({ heatmapData, stats }) {
  const [hoveredDay, setHoveredDay] = useState(null);

  const safeDays = Array.isArray(heatmapData) ? heatmapData : [];

  const weeks = [];
  if (safeDays.length > 0) {
    let currentWeek = [];
    safeDays.forEach((day, index) => {
      currentWeek.push(day);
      if (day.dayOfWeek === 6 || index === safeDays.length - 1) {
        weeks.push(currentWeek);
        currentWeek = [];
      }
    });
  }

  return (
    <div className="rounded-2xl border border-[#E7DCCF] bg-[#FFFCF7] p-5 shadow-xs">
      <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#D97706]">
            <Calendar className="h-3.5 w-3.5" />
            <span>Study Consistency</span>
          </div>
          <h2 className="mt-0.5 text-lg font-bold text-[#3B2F2F]">
            Focus Activity
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5 rounded-xl border border-[#E7DCCF] bg-[#FFF8F0] px-2.5 py-1 text-[#3B2F2F]">
            <Clock className="h-3.5 w-3.5 text-[#D97706]" />
            <span className="font-['JetBrains_Mono'] tabular-nums">
              <strong>{stats?.totalHoursStudied ?? 0}h</strong> focused in{" "}
              {safeDays.length || 112} days
            </span>
          </div>
          <div className="flex items-center gap-1.5 rounded-xl border border-[#FDE68A] bg-[#FEF3C7] px-2.5 py-1 font-bold text-[#D97706]">
            <Flame className="h-3.5 w-3.5" />
            <span className="font-['JetBrains_Mono'] tabular-nums">
              {stats?.totalActiveDays ?? 0} active days
            </span>
          </div>
        </div>
      </div>

      <div className="relative pb-2">
        {weeks.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#3B2F2F]/50">
            No study activity recorded yet.
          </p>
        ) : (
          <div className="flex min-w-max items-start gap-1">
            <div className="flex flex-col gap-1 pr-2 text-[9px] font-bold text-[#3B2F2F]/40 select-none">
              {WEEKDAY_LABELS.map((label, index) => (
                <span
                  key={label}
                  className="flex h-3.5 items-center leading-none"
                  style={{ visibility: index % 2 === 0 ? "visible" : "hidden" }}
                >
                  {label}
                </span>
              ))}
            </div>

            {weeks.map((week, weekIndex) => (
              <div key={weekIndex} className="flex flex-col gap-1">
                {week.map((day) => (
                  <div key={day.date} className="relative">
                    <button
                      type="button"
                      aria-label={`${formatDate(day.date)}: ${day.minutes} minutes`}
                      title={`${formatDate(day.date)}: ${day.minutes} min (${day.xp} XP)`}
                      onMouseEnter={() => setHoveredDay(day)}
                      onMouseLeave={() => setHoveredDay(null)}
                      onFocus={() => setHoveredDay(day)}
                      onBlur={() => setHoveredDay(null)}
                      className={`h-3.5 w-3.5 cursor-pointer rounded-[3px] border transition-all duration-150 hover:z-10 hover:scale-125 hover:ring-2 hover:ring-[#3B2F2F] ${
                        LEVEL_COLORS[day.level] || LEVEL_COLORS[0]
                      }`}
                    />

                    {hoveredDay?.date === day.date ? (
                      <div className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-1 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-xl border border-[#E7DCCF]/20 bg-[#3B2F2F] px-3 py-1.5 font-['JetBrains_Mono'] text-xs text-[#FFF8F0] shadow-lg">
                        <span>{formatDate(day.date)}:</span>
                        <span className="font-bold tabular-nums text-[#FDE68A]">
                          {day.minutes} min ({day.xp} XP)
                        </span>
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-[#E7DCCF]/50 pt-3 text-[11px] text-[#3B2F2F]/60">
        <span>Past {safeDays.length || 112} days of daily consistency</span>
        <div className="flex items-center gap-1.5 font-['JetBrains_Mono'] text-[10px]">
          <span>Less</span>
          <div className="h-[10px] w-[10px] rounded-[2px] border border-[#E7DCCF]/60 bg-[#E7DCCF]/40" />
          <div className="h-[10px] w-[10px] rounded-[2px] border border-[#FDE68A] bg-[#FEF3C7]" />
          <div className="h-[10px] w-[10px] rounded-[2px] border border-[#FCD34D] bg-[#FDE68A]" />
          <div className="h-[10px] w-[10px] rounded-[2px] border border-[#B45309] bg-[#D97706]" />
          <div className="h-[10px] w-[10px] rounded-[2px] border border-[#78350F] bg-[#92400E]" />
          <span>More</span>
        </div>
      </div>
    </div>
  );
}

export default StudyHeatmap;
