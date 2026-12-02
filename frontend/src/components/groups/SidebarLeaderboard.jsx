import { useState } from "react";
import {
  Award,
  Crown,
  Medal,
  MoreVertical,
  Shield,
  ShieldCheck,
  Trophy,
  UserMinus,
  Users,
} from "lucide-react";
import InitialAvatar from "../ui/InitialAvatar.jsx";

function getId(value) {
  return value?._id || value?.id || value;
}

function formatWeekly(minutes) {
  const safe = Math.max(0, Math.floor(Number(minutes) || 0));
  if (safe === 0) return "0h";
  if (safe < 60) return `${safe}m`;
  const hours = safe / 60;
  return `${Number.isInteger(hours) ? hours : hours.toFixed(1)}h`;
}

function RoleBadge({ role }) {
  if (role === "owner") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-1.5 py-0.5 text-[10px] font-bold text-[#B45309]">
        <Crown size={10} aria-hidden="true" />
        Owner
      </span>
    );
  }
  if (role === "admin") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#E7DCCF]/70 px-1.5 py-0.5 text-[10px] font-bold text-[#3B2F2F]">
        <ShieldCheck size={10} aria-hidden="true" />
        Admin
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF8F0] px-1.5 py-0.5 text-[10px] font-semibold text-[#7C6A5D]">
      <Shield size={10} aria-hidden="true" />
      Member
    </span>
  );
}

const PODIUM_STYLES = {
  1: {
    card: "border-[#D97706] bg-gradient-to-b from-[#FEF3C7] to-[#FFFCF7] pt-2",
    icon: "text-[#D97706]",
    Icon: Crown,
  },
  2: {
    card: "border-[#E7DCCF] bg-[#FFF8F0] pt-5",
    icon: "text-[#7C6A5D]",
    Icon: Medal,
  },
  3: {
    card: "border-[#E7DCCF] bg-[#FFF8F0] pt-7",
    icon: "text-[#B45309]",
    Icon: Award,
  },
};

function SidebarLeaderboard({
  members = [],
  currentUserId,
  currentUserRole = "member",
  onUpdateRole,
  onKick,
  busy = false,
}) {
  const [openMenuId, setOpenMenuId] = useState(null);
  const sorted = [...members].sort(
    (first, second) =>
      Number(second.weeklyStudyMinutes || 0) -
      Number(first.weeklyStudyMinutes || 0),
  );
  const podium = [sorted[1], sorted[0], sorted[2]];
  const remaining = sorted.slice(3);

  if (!sorted.length) {
    return (
      <section className="flex flex-1 flex-col rounded-2xl border border-[#E7DCCF] bg-[#FFFCF7] p-4 shadow-xs">
        <div className="flex items-center gap-2">
          <Trophy size={16} className="text-[#D97706]" aria-hidden="true" />
          <h2 className="text-sm font-bold text-[#3B2F2F]">Leaderboard</h2>
        </div>
        <div className="mt-4 flex flex-1 items-center justify-center gap-2 rounded-xl border border-dashed border-[#E7DCCF] bg-[#FFF8F0] p-4 text-xs text-[#7C6A5D]">
          <Users size={15} aria-hidden="true" />
          Members will appear here.
        </div>
      </section>
    );
  }

  return (
    <section className="flex min-h-0 flex-1 flex-col rounded-2xl border border-[#E7DCCF] bg-[#FFFCF7] shadow-xs">
      <div className="flex items-center justify-between gap-2 border-b border-[#E7DCCF] px-4 py-3">
        <div className="flex items-center gap-2">
          <Trophy size={16} className="text-[#D97706]" aria-hidden="true" />
          <h2 className="text-sm font-bold text-[#3B2F2F]">Leaderboard</h2>
        </div>
        <span className="text-[11px] font-semibold text-[#7C6A5D]">This week</span>
      </div>

      <div className="px-4 py-4">
        <div className="grid grid-cols-3 items-end gap-2">
          {podium.map((entry, index) => {
            const rank = index === 0 ? 2 : index === 1 ? 1 : 3;
            const style = PODIUM_STYLES[rank];
            const PodiumIcon = style.Icon;
            const user = entry?.user || {};
            const hours = formatWeekly(entry?.weeklyStudyMinutes);

            if (!entry) {
              return (
                <div
                  key={`empty-${rank}`}
                  className="h-20 rounded-xl border border-dashed border-[#E7DCCF] bg-[#FFF8F0]"
                />
              );
            }

            return (
              <div
                key={String(getId(user) || rank)}
                className={`flex min-w-0 flex-col items-center rounded-xl border px-1.5 pb-2 text-center ${style.card}`}
              >
                <PodiumIcon
                  size={rank === 1 ? 16 : 14}
                  className={style.icon}
                  aria-hidden="true"
                />
                <InitialAvatar
                  avatar={user.avatar}
                  name={user.name}
                  size={rank === 1 ? 36 : 30}
                  className="mt-1.5"
                />
                <p
                  className={`mt-1 w-full truncate text-[11px] font-bold ${
                    rank === 1 ? "text-[#B45309]" : "text-[#3B2F2F]"
                  }`}
                >
                  {user.name || "Member"}
                </p>
                <p className="font-['JetBrains_Mono'] text-[10px] font-bold tabular-nums text-[#7C6A5D]">
                  {hours}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
        {remaining.length ? (
          <div className="space-y-1.5">
            {remaining.map((entry, index) => {
              const user = entry.user || {};
              const userId = getId(user);
              const isSelf = String(userId) === String(currentUserId || "");
              const isOwner = entry.role === "owner";
              const canManageRole =
                currentUserRole === "owner" && !isSelf && !isOwner;
              const canKick =
                !isSelf &&
                !isOwner &&
                (currentUserRole === "owner" ||
                  (currentUserRole === "admin" && entry.role !== "admin"));
              const hasMenu = canManageRole || canKick;
              const menuKey = String(getId(entry) || userId || index);

              return (
                <div
                  key={menuKey}
                  className={`relative flex items-center gap-2 rounded-xl border px-2.5 py-2 ${
                    isSelf
                      ? "border-[#D97706] bg-[#FEF3C7]/60"
                      : "border-[#E7DCCF] bg-[#FFF8F0]"
                  }`}
                >
                  <span className="w-5 shrink-0 font-['JetBrains_Mono'] text-[11px] font-bold tabular-nums text-[#7C6A5D]">
                    {index + 4}
                  </span>
                  <InitialAvatar avatar={user.avatar} name={user.name} size={26} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-xs font-bold text-[#3B2F2F]">
                        {user.name || "Member"}
                        {isSelf ? " (You)" : ""}
                      </p>
                      <RoleBadge role={entry.role || "member"} />
                    </div>
                    <p className="font-['JetBrains_Mono'] text-[10px] font-bold tabular-nums text-[#7C6A5D]">
                      {formatWeekly(entry.weeklyStudyMinutes)}
                    </p>
                  </div>

                  {hasMenu ? (
                    <button
                      type="button"
                      onClick={() =>
                        setOpenMenuId(openMenuId === menuKey ? null : menuKey)
                      }
                      disabled={busy}
                      className="rounded-lg p-1.5 text-[#7C6A5D] transition hover:bg-[#E7DCCF]/60 hover:text-[#B45309] active:scale-95 disabled:opacity-50"
                      aria-label={`Manage ${user.name || "member"}`}
                    >
                      <MoreVertical size={14} aria-hidden="true" />
                    </button>
                  ) : null}

                  {hasMenu && openMenuId === menuKey ? (
                    <div className="absolute right-2 top-9 z-20 w-40 rounded-xl border border-[#E7DCCF] bg-[#FFFCF7] p-1 shadow-warm-lg">
                      {canManageRole ? (
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuId(null);
                            onUpdateRole?.(
                              userId,
                              entry.role === "admin" ? "member" : "admin",
                            );
                          }}
                          disabled={busy}
                          className="flex w-full items-center gap-1.5 rounded-lg px-2 py-1.5 text-left text-[11px] font-semibold text-[#3B2F2F] transition hover:bg-[#FEF3C7] active:scale-95 disabled:opacity-50"
                        >
                          <Shield size={12} aria-hidden="true" />
                          {entry.role === "admin" ? "Remove admin" : "Make admin"}
                        </button>
                      ) : null}
                      {canKick ? (
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuId(null);
                            onKick?.(userId);
                          }}
                          disabled={busy}
                          className="flex w-full items-center gap-1.5 rounded-lg px-2 py-1.5 text-left text-[11px] font-semibold text-[#B91C1C] transition hover:bg-[#EF4444]/10 active:scale-95 disabled:opacity-50"
                        >
                          <UserMinus size={12} aria-hidden="true" />
                          Remove from group
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : (
          <p className="px-2 py-4 text-center text-[11px] text-[#7C6A5D]">
            Top three members are leading the group.
          </p>
        )}
      </div>
    </section>
  );
}

export default SidebarLeaderboard;
