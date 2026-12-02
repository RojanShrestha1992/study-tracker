import { useState } from "react";
import {
  Crown,
  MoreVertical,
  Shield,
  ShieldCheck,
  UserMinus,
  Users,
} from "lucide-react";
import InitialAvatar from "../ui/InitialAvatar.jsx";

function getId(value) {
  return value?._id || value?.id || value;
}

function formatWeekly(minutes) {
  const safe = Math.max(0, Math.floor(Number(minutes) || 0));
  if (safe === 0) return "0m";
  if (safe < 60) return `${safe}m`;
  const hours = safe / 60;
  return `${Number.isInteger(hours) ? hours : hours.toFixed(1)}h`;
}

function RoleBadge({ role }) {
  if (role === "owner") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-bold text-[#B45309]">
        <Crown size={12} aria-hidden="true" />
        Owner
      </span>
    );
  }
  if (role === "admin") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#E7DCCF]/70 px-2 py-0.5 text-[11px] font-bold text-[#3B2F2F]">
        <ShieldCheck size={12} aria-hidden="true" />
        Admin
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF8F0] px-2 py-0.5 text-[11px] font-semibold text-[#7C6A5D]">
      <Shield size={12} aria-hidden="true" />
      Member
    </span>
  );
}

function MemberRoster({
  members = [],
  currentUserId,
  currentUserRole,
  onUpdateRole,
  onKick,
  busy = false,
}) {
  const [openMenuId, setOpenMenuId] = useState(null);

  if (!members.length) {
    return (
      <section className="rounded-3xl border border-[#E7DCCF] bg-[#FFFCF7] p-6 shadow-warm">
        <div className="flex items-center gap-3 text-sm text-[#7C6A5D]">
          <Users size={18} aria-hidden="true" />
          Members will appear here once they join.
        </div>
      </section>
    );
  }

  const sorted = [...members].sort((first, second) => {
    const order = { owner: 0, admin: 1, member: 2 };
    const roleDifference =
      (order[first.role] ?? 2) - (order[second.role] ?? 2);
    if (roleDifference !== 0) return roleDifference;
    return (
      Number(second.weeklyStudyMinutes || 0) -
      Number(first.weeklyStudyMinutes || 0)
    );
  });

  return (
    <section className="rounded-3xl border border-[#E7DCCF] bg-[#FFFCF7] p-6 shadow-warm">
      <div className="mb-5">
        <h2 className="text-lg font-bold text-[#3B2F2F]">Members</h2>
        <p className="mt-1 text-xs text-[#7C6A5D]">
          Roles and weekly contribution
        </p>
      </div>

      <div className="space-y-2">
        {sorted.map((entry) => {
          const user = entry.user || {};
          const userId = getId(user);
          const memberId = getId(entry) || userId;
          const isSelf = String(userId) === String(currentUserId || "");
          const isOwner = entry.role === "owner";
          const canManageRole =
            currentUserRole === "owner" && !isSelf && !isOwner;
          const canKick =
            !isSelf &&
            !isOwner &&
            (currentUserRole === "owner" ||
              (currentUserRole === "admin" && entry.role !== "admin"));
          const isMenuOpen = openMenuId === String(memberId);
          const hasMenu = canManageRole || canKick;

          return (
            <div
              key={String(memberId)}
              className={`flex items-center gap-3 rounded-2xl border p-3 ${
                isSelf
                  ? "border-[#D97706] bg-[#FEF3C7]/60"
                  : "border-[#E7DCCF] bg-[#FFF8F0]"
              }`}
            >
              <InitialAvatar avatar={user.avatar} name={user.name} size={36} />

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate text-sm font-bold text-[#3B2F2F]">
                    {user.name || "Member"}
                    {isSelf ? " (You)" : ""}
                  </p>
                  <RoleBadge role={entry.role || "member"} />
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#7C6A5D]">
                  <span className="font-['JetBrains_Mono'] tabular-nums">
                    Lvl {user.level || 1}
                  </span>
                  <span className="font-['JetBrains_Mono'] tabular-nums">
                    {formatWeekly(entry.weeklyStudyMinutes)} this week
                  </span>
                  <span className="font-['JetBrains_Mono'] tabular-nums">
                    {Number(entry.totalContributedXP || 0).toLocaleString()} XP
                  </span>
                </div>
              </div>

              {hasMenu ? (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenMenuId(isMenuOpen ? null : String(memberId))
                    }
                    disabled={busy}
                    className="rounded-lg p-2 text-[#7C6A5D] transition hover:bg-[#E7DCCF]/60 hover:text-[#B45309] active:scale-95 disabled:opacity-50"
                    aria-label={`Manage ${user.name || "member"}`}
                  >
                    <MoreVertical size={16} aria-hidden="true" />
                  </button>

                  {isMenuOpen ? (
                    <div className="absolute right-0 top-10 z-10 w-48 overflow-hidden rounded-2xl border border-[#E7DCCF] bg-[#FFFCF7] p-1 shadow-warm-lg">
                      {canManageRole ? (
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuId(null);
                            onUpdateRole(
                              userId,
                              entry.role === "admin" ? "member" : "admin",
                            );
                          }}
                          disabled={busy}
                          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold text-[#3B2F2F] transition hover:bg-[#FEF3C7] active:scale-95 disabled:opacity-50"
                        >
                          <Shield size={14} aria-hidden="true" />
                          {entry.role === "admin"
                            ? "Remove admin"
                            : "Make admin"}
                        </button>
                      ) : null}
                      {canKick ? (
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuId(null);
                            onKick(userId);
                          }}
                          disabled={busy}
                          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold text-[#B91C1C] transition hover:bg-[#EF4444]/10 active:scale-95 disabled:opacity-50"
                        >
                          <UserMinus size={14} aria-hidden="true" />
                          Remove from group
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default MemberRoster;
