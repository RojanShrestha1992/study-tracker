import { useEffect, useRef, useState } from "react";
import {
  Check,
  Clock,
  Copy,
  Crown,
  LogOut,
  MoreVertical,
  Pencil,
  Play,
  RefreshCw,
  Sparkles,
  Users,
} from "lucide-react";
import GroupSwitcherDropdown from "./GroupSwitcherDropdown.jsx";

function GroupWorkspaceHeader({
  role = "member",
  memberCount = 0,
  weeklyHours = "0.0",
  groupXP = "0",
  inviteCode = "",
  copiedCode = false,
  onCopyInvite,
  onStudyNow,
  onEditGroup,
  onRegenerateInvite,
  onLeave,
  onOpenCreateModal,
  onOpenJoinModal,
}) {
  const [isActionMenuOpen, setActionMenuOpen] = useState(false);
  const actionMenuRef = useRef(null);

  useEffect(() => {
    const closeActionMenu = (event) => {
      if (!actionMenuRef.current?.contains(event.target)) {
        setActionMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", closeActionMenu);
    return () => document.removeEventListener("mousedown", closeActionMenu);
  }, []);

  return (
    <header className="mb-5 flex h-16 items-center justify-between gap-4 rounded-2xl border border-[#E7DCCF] bg-[#FFFCF7] px-5 shadow-xs">
      <div className="flex min-w-0 items-center gap-3">
        <GroupSwitcherDropdown
          onOpenCreateModal={onOpenCreateModal}
          onOpenJoinModal={onOpenJoinModal}
        />

        <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-2.5 py-1 text-[11px] font-bold text-[#B45309]">
          <Crown size={12} aria-hidden="true" />
          {role}
        </span>
        <span className="hidden items-center gap-1.5 text-xs font-semibold text-[#7C6A5D] sm:inline-flex">
          <Users size={14} aria-hidden="true" />
          <span className="font-['JetBrains_Mono'] tabular-nums">{memberCount}</span>
        </span>
      </div>

      <div className="hidden flex-1 items-center justify-center gap-2 md:flex">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E7DCCF] bg-[#FFF8F0] px-3 py-1.5 text-xs font-semibold text-[#7C6A5D]">
          <Sparkles size={14} className="text-[#D97706]" aria-hidden="true" />
          <span className="font-['JetBrains_Mono'] tabular-nums text-[#B45309]">{groupXP} XP</span>
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E7DCCF] bg-[#FFF8F0] px-3 py-1.5 text-xs font-semibold text-[#7C6A5D]">
          <Clock size={14} className="text-[#D97706]" aria-hidden="true" />
          <span className="font-['JetBrains_Mono'] tabular-nums text-[#3B2F2F]">{weeklyHours}h weekly</span>
        </span>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onCopyInvite}
          className="rounded-full border border-[#E7DCCF] bg-[#FFF8F0] px-3 py-1.5 font-['JetBrains_Mono'] text-xs font-bold tabular-nums text-[#B45309] transition hover:border-[#D97706] active:scale-95"
          aria-label="Copy invite code"
        >
          <span className="inline-flex items-center gap-1.5">
            {copiedCode ? (
              <Check size={13} aria-hidden="true" />
            ) : (
              <Copy size={13} aria-hidden="true" />
            )}
            {inviteCode}
          </span>
        </button>

        <button
          type="button"
          onClick={onStudyNow}
          className="rounded-xl bg-[#65A30D] px-3.5 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-[#4D7C0F] active:scale-95"
        >
          <span className="inline-flex items-center gap-1.5">
            <Play size={14} aria-hidden="true" />
            Study Now
          </span>
        </button>

        <div className="relative" ref={actionMenuRef}>
          <button
            type="button"
            onClick={() => setActionMenuOpen((previous) => !previous)}
            className="rounded-xl border border-[#E7DCCF] bg-[#FFF8F0] p-2 text-[#7C6A5D] transition hover:border-[#D97706] hover:text-[#B45309] active:scale-95"
            aria-label="Group actions"
          >
            <MoreVertical size={16} aria-hidden="true" />
          </button>

          {isActionMenuOpen ? (
            <div className="absolute right-0 top-11 z-50 w-48 rounded-2xl border border-[#E7DCCF] bg-[#FFFCF7] p-1.5 shadow-warm-lg">
              <button
                type="button"
                onClick={() => {
                  setActionMenuOpen(false);
                  onEditGroup?.();
                }}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold text-[#3B2F2F] transition hover:bg-[#FEF3C7] active:scale-95"
              >
                <Pencil size={14} aria-hidden="true" />
                Edit Group
              </button>
              <button
                type="button"
                onClick={() => {
                  setActionMenuOpen(false);
                  onRegenerateInvite?.();
                }}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold text-[#3B2F2F] transition hover:bg-[#FEF3C7] active:scale-95"
              >
                <RefreshCw size={14} aria-hidden="true" />
                Regenerate Code
              </button>
              <button
                type="button"
                onClick={() => {
                  setActionMenuOpen(false);
                  onLeave?.();
                }}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold text-[#B91C1C] transition hover:bg-[#EF4444]/10 active:scale-95"
              >
                <LogOut size={14} aria-hidden="true" />
                Leave Group
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}

export default GroupWorkspaceHeader;
