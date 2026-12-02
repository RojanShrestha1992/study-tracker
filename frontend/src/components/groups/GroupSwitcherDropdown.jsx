import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, KeyRound, Plus, Users } from "lucide-react";
import useGroupStore from "../../stores/groupStore.js";

function sameId(left, right) {
  return Boolean(left && right && String(left) === String(right));
}

function groupIdOf(group) {
  return group?._id || group?.id;
}

function GroupSwitcherDropdown({ onOpenCreateModal, onOpenJoinModal }) {
  const myGroups = useGroupStore((state) => state.myGroups);
  const activeGroup = useGroupStore((state) => state.activeGroup);
  const switchActiveGroup = useGroupStore((state) => state.switchActiveGroup);
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen((previous) => !previous)}
        className="flex items-center gap-2.5 rounded-xl border border-[#E7DCCF] bg-[#FFF8F0] px-3.5 py-2 text-left transition-all hover:border-[#D97706]/40 active:scale-95"
        aria-expanded={isOpen}
        aria-label="Switch study group"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#D97706]/30 bg-[#D97706]/10 text-[#D97706]">
          <Users size={16} aria-hidden="true" />
        </span>
        <span className="min-w-0">
          <span className="block text-xs font-semibold uppercase tracking-wider text-[#3B2F2F]/60">
            Study Group
          </span>
          <span className="block max-w-[150px] truncate text-sm font-bold text-[#3B2F2F] sm:max-w-[200px]">
            {activeGroup?.name || "Select a Group"}
          </span>
        </span>
        <ChevronDown
          size={16}
          className={`shrink-0 text-[#3B2F2F]/50 transition-transform ${isOpen ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>

      {isOpen ? (
        <div className="absolute left-0 top-full z-50 mt-2 w-72 rounded-2xl border border-[#E7DCCF] bg-[#FFFCF7] p-2 shadow-xl animate-in fade-in zoom-in-95 duration-150">
          <div className="border-b border-[#E7DCCF] px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-[#3B2F2F]/50">
            My Study Groups ({myGroups.length})
          </div>

          <div className="max-h-60 space-y-1 overflow-y-auto py-1">
            {myGroups.length ? (
              myGroups.map((group) => {
                const isSelected = sameId(groupIdOf(group), groupIdOf(activeGroup));
                return (
                  <button
                    key={groupIdOf(group)}
                    type="button"
                    onClick={() => {
                      void switchActiveGroup(groupIdOf(group));
                      setIsOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold transition-all active:scale-95 ${
                      isSelected
                        ? "bg-[#3B2F2F] text-[#FFF8F0]"
                        : "text-[#3B2F2F] hover:bg-[#FFF8F0]"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="truncate">{group.name}</span>
                      <span
                        className={`rounded px-1.5 py-0.5 font-['JetBrains_Mono'] text-[10px] tabular-nums ${
                          isSelected
                            ? "bg-white/20 text-white"
                            : "bg-[#E7DCCF]/50 text-[#3B2F2F]/70"
                        }`}
                      >
                        {group.memberCount || group.members?.length || 1}m
                      </span>
                    </span>
                    {isSelected ? (
                      <Check size={14} className="shrink-0 text-[#D97706]" aria-hidden="true" />
                    ) : null}
                  </button>
                );
              })
            ) : (
              <p className="px-3 py-3 text-xs text-[#7C6A5D]">No groups yet</p>
            )}
          </div>

          <div className="mt-1 space-y-1 border-t border-[#E7DCCF] pt-2">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                onOpenCreateModal?.();
              }}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-[#D97706] transition-colors hover:bg-[#FEF3C7] active:scale-95"
            >
              <Plus size={14} aria-hidden="true" />
              Create Another Group
            </button>
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                onOpenJoinModal?.();
              }}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[#3B2F2F]/80 transition-colors hover:bg-[#FFF8F0] active:scale-95"
            >
              <KeyRound size={14} aria-hidden="true" />
              Join with Code
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default GroupSwitcherDropdown;
