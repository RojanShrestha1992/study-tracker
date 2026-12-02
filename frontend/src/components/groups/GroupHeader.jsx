import { Check, Copy, LogOut, Play, Settings, Users } from "lucide-react";
import Button from "../ui/Button.jsx";

function GroupHeader({
  group,
  role,
  memberCount,
  weeklyHours,
  groupXP,
  canManage,
  copiedCode,
  onCopyInvite,
  onStudyNow,
  onSettings,
  onLeave,
}) {
  return (
    <section className="rounded-3xl border border-[#E7DCCF] bg-[#FFFCF7] p-6 shadow-warm">
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-2xl font-bold text-[#3B2F2F]">{group.name}</h2>
            <span className="rounded-full bg-[#FEF3C7] px-3 py-1 text-xs font-bold capitalize text-[#B45309]">
              {role}
            </span>
          </div>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#7C6A5D]">
            {group.description || "A shared space to stay consistent."}
          </p>
          <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold text-[#7C6A5D]">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF8F0] px-3 py-1">
              <Users size={13} aria-hidden="true" />
              <span className="font-['JetBrains_Mono'] tabular-nums">
                {memberCount}
              </span>
              members
            </span>
            <span className="rounded-full bg-[#FFF8F0] px-3 py-1">
              <span className="font-['JetBrains_Mono'] tabular-nums">
                {weeklyHours}
              </span>
              group hours this week
            </span>
            <span className="rounded-full bg-[#FFF8F0] px-3 py-1">
              <span className="font-['JetBrains_Mono'] tabular-nums">
                {groupXP}
              </span>
              group XP
            </span>
          </div>
        </div>

        <div className="flex w-full flex-col gap-3 sm:w-auto sm:min-w-72">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#E7DCCF] bg-[#FFF8F0] px-3 py-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#7C6A5D]">
                Invite code
              </p>
              <p className="font-['JetBrains_Mono'] text-sm font-bold uppercase tabular-nums tracking-[0.2em] text-[#B45309]">
                {group.inviteCode}
              </p>
            </div>
            <button
              type="button"
              onClick={onCopyInvite}
              className="rounded-lg p-2 text-[#D97706] transition hover:bg-[#FACC15]/30 active:scale-95"
              aria-label="Copy invite code"
            >
              {copiedCode ? (
                <Check size={16} aria-hidden="true" />
              ) : (
                <Copy size={16} aria-hidden="true" />
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={onStudyNow}
            className="rounded-xl bg-gradient-badge px-5 py-2.5 text-sm font-semibold text-white shadow-warm transition-all duration-200 hover:brightness-110 active:scale-95"
          >
            <Play size={16} className="mr-2 inline" aria-hidden="true" />
            Study With Group
          </button>

          <div className="flex flex-wrap gap-2">
            {canManage ? (
              <Button variant="secondary" size="sm" onClick={onSettings}>
                <Settings size={15} className="mr-1.5 inline" aria-hidden="true" />
                Group Settings
              </Button>
            ) : null}
            <Button variant="ghost" size="sm" onClick={onLeave}>
              <LogOut size={15} className="mr-1.5 inline" aria-hidden="true" />
              Leave
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}

export default GroupHeader;
