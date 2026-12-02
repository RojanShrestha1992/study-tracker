import { BookOpen, Clock, Play, Users } from "lucide-react";
import { Link } from "react-router-dom";
import InitialAvatar from "../ui/InitialAvatar.jsx";

function formatRemaining(seconds) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  const minutes = Math.floor(total / 60);
  const remainingSeconds = total % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
}

function LivePresenceBar({ presence = [], groupId }) {
  const members = Array.isArray(presence) ? presence : [];

  if (members.length === 0) {
    return (
      <section className="rounded-3xl border border-[#E7DCCF] bg-[#FFF8F0] p-5 shadow-warm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E7DCCF]/60 text-[#7C6A5D]">
              <Clock size={20} aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-bold text-[#3B2F2F]">No one is studying right now</h2>
              <p className="mt-0.5 text-sm text-[#7C6A5D]">
                Start a focus session and your group will see you here.
              </p>
            </div>
          </div>
          <Link
            to="/timer"
            state={{ boundGroupId: groupId }}
            className="inline-flex items-center gap-2 rounded-xl border border-sand bg-surface px-4 py-2 text-sm font-semibold text-espresso transition hover:border-primary hover:bg-primary-light active:scale-95"
          >
            <Play size={15} aria-hidden="true" />
            Start focus
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-3xl border border-[#E7DCCF] bg-[#FFF8F0] p-5 shadow-warm">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Users size={18} className="text-[#D97706]" aria-hidden="true" />
          <h2 className="font-bold text-[#3B2F2F]">
            <span className="font-['JetBrains_Mono'] tabular-nums">
              {members.length}
            </span>{" "}
            studying right now
          </h2>
        </div>
        <span className="flex items-center gap-2 text-xs font-semibold text-[#65A30D]">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#65A30D] opacity-60" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#65A30D]" />
          </span>
          Live
        </span>
      </div>

      <div className="space-y-3">
        {members.map((member, index) => {
          const displayName =
            member.name || member.username || member.user?.name || "Member";
          const subjectName = member.subjectName || "Focus session";

          return (
            <div
              key={member.userId || `${displayName}-${index}`}
              className="flex items-center gap-3 rounded-2xl border border-[#E7DCCF] bg-[#FFFCF7] p-3 sm:p-4"
            >
              <div className="relative shrink-0">
                <InitialAvatar
                  avatar={member.avatar || member.user?.avatar}
                  name={displayName}
                  size={44}
                />
                <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[#FFFCF7] bg-[#65A30D]" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                  <p
                    title={displayName}
                    className="max-w-[14rem] truncate whitespace-nowrap text-base font-bold text-[#3B2F2F] sm:max-w-none"
                  >
                    {displayName}
                  </p>
                  {member.level ? (
                    <span className="shrink-0 rounded-full bg-[#FEF3C7] px-2 py-0.5 font-['JetBrains_Mono'] text-[11px] font-bold tabular-nums text-[#B45309]">
                      Lvl {member.level}
                    </span>
                  ) : null}
                  <span className="inline-flex min-w-0 items-center gap-1 text-xs text-[#7C6A5D]">
                    <BookOpen
                      size={13}
                      className="shrink-0 text-[#D97706]"
                      aria-hidden="true"
                    />
                    <span className="truncate">{subjectName}</span>
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#7C6A5D]">Studying now</p>
              </div>

              <div className="shrink-0 text-right">
                <p className="font-['JetBrains_Mono'] text-base font-bold tabular-nums text-[#B45309]">
                  {formatRemaining(member.remainingSeconds)}
                </p>
                <p className="text-[10px] font-bold uppercase tracking-wide text-[#7C6A5D]">
                  left
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default LivePresenceBar;
