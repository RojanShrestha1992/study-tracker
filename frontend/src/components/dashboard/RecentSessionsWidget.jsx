import { Clock, History } from "lucide-react";
import { Link } from "react-router-dom";
import IconSymbol from "../ui/IconSymbol.jsx";
import { formatDuration, timeAgo } from "../../utils/formatDate.js";

function RecentSessionsWidget({ sessions }) {
  const safe = Array.isArray(sessions) ? sessions.slice(0, 5) : [];

  return (
    <div className="rounded-2xl border border-[#E7DCCF] bg-[#FFFCF7] p-5 shadow-xs">
      <div className="flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-sm font-bold text-[#3B2F2F]">
          <History className="h-4 w-4 text-[#D97706]" />
          Recent Sessions
        </h3>
        <Link
          to="/timer"
          className="text-xs font-semibold text-[#D97706] hover:text-[#B45309] hover:underline"
        >
          Start one
        </Link>
      </div>

      {safe.length === 0 ? (
        <div className="mt-3 flex items-center gap-3 rounded-xl border border-dashed border-[#E7DCCF] bg-[#FFF8F0] px-3 py-3">
          <Clock className="h-5 w-5 text-[#3B2F2F]/30" />
          <p className="text-xs text-[#3B2F2F]/50">
            No sessions yet. Your focus history will show up here.
          </p>
        </div>
      ) : (
        <div className="mt-2">
          {safe.map((session) => {
            const subject = session.subject || session.subjectId;
            return (
              <div
                key={session._id}
                className="flex items-center gap-3 border-b border-[#E7DCCF]/60 py-2.5 last:border-b-0"
              >
                <div
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
                  style={{
                    backgroundColor: subject?.color
                      ? `${subject.color}1A`
                      : "#FEF3C7",
                  }}
                >
                  <IconSymbol
                    symbol={subject?.icon}
                    size={18}
                    style={{ color: subject?.color || "#D97706" }}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-[#3B2F2F]">
                    {subject?.name || "Focus session"}
                  </p>
                  <p className="text-[11px] text-[#3B2F2F]/50">
                    {timeAgo(session.completedAt)}
                  </p>
                </div>
                <span className="font-['JetBrains_Mono'] text-xs font-bold tabular-nums text-[#3B2F2F]">
                  {formatDuration(session.duration)}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default RecentSessionsWidget;
