import { Radio, Users } from "lucide-react";
import InitialAvatar from "../ui/InitialAvatar.jsx";

function SidebarLivePresence({ presence = [] }) {
  const activeMembers = Array.isArray(presence) ? presence : [];

  return (
    <section className="rounded-2xl border border-[#E7DCCF] bg-[#FFFCF7] p-4 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#65A30D] opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#65A30D]" />
          </span>
          <h2 className="text-sm font-bold text-[#3B2F2F]">Live Now</h2>
        </div>
        <span className="font-['JetBrains_Mono'] text-xs font-bold tabular-nums text-[#65A30D]">
          {activeMembers.length} active
        </span>
      </div>

      {activeMembers.length ? (
        <div className="mt-3 space-y-2">
          {activeMembers.map((entry) => {
            const userId = entry?.userId || entry?.id;
            const remainingSeconds = Math.max(0, Number(entry?.remainingSeconds) || 0);
            const remainingMinutes = Math.ceil(remainingSeconds / 60);

            return (
              <div
                key={String(userId || entry?.username || entry?.name)}
                className="flex items-center gap-2.5 rounded-xl border border-[#E7DCCF] bg-[#FFF8F0] px-2.5 py-2"
              >
                <InitialAvatar
                  avatar={entry?.avatar}
                  name={entry?.username || entry?.name || "Member"}
                  size={30}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-xs font-bold text-[#3B2F2F]">
                      {entry?.username || entry?.name || "Member"}
                    </p>
                    <span className="rounded-full bg-[#E7DCCF]/70 px-1.5 py-0.5 font-['JetBrains_Mono'] text-[10px] font-bold tabular-nums text-[#7C6A5D]">
                      Lvl {entry?.level || 1}
                    </span>
                  </div>
                  <p className="truncate text-[11px] text-[#7C6A5D]">
                    {entry?.subjectName || "Focus session"}
                  </p>
                </div>
                <span className="font-['JetBrains_Mono'] text-xs font-bold tabular-nums text-[#D97706]">
                  {remainingMinutes}m
                </span>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-dashed border-[#E7DCCF] bg-[#FFF8F0] px-3 py-4 text-xs text-[#7C6A5D]">
          <Users size={15} aria-hidden="true" />
          No one is focusing right now.
        </div>
      )}

      <div className="mt-3 flex items-center gap-1.5 text-[11px] font-semibold text-[#7C6A5D]">
        <Radio size={12} className="text-[#65A30D]" aria-hidden="true" />
        Presence updates live with each study timer.
      </div>
    </section>
  );
}

export default SidebarLivePresence;
