import { Check, Lock } from "lucide-react";
import Button from "../ui/Button.jsx";
import Modal from "../ui/Modal.jsx";
import BadgeIcon from "./BadgeIcon.jsx";
import {
  formatBadgeProgress,
  getBadgePercent,
} from "../../utils/achievementUtils.js";

function formatFullDate(dateString) {
  if (!dateString) return "";

  const date = new Date(dateString);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function BadgeDetailModal({ badge, isOpen, onClose }) {
  if (!badge) {
    return null;
  }

  const percent = getBadgePercent(badge.currentValue, badge.targetValue);
  const categoryLabel = badge.category
    ? badge.category.charAt(0).toUpperCase() + badge.category.slice(1)
    : "Badge";

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={badge.title}>
      <div className="text-center">
        {badge.isUnlocked ? (
          <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full border-2 border-[#D97706] bg-[#FEF3C7] text-[#D97706] shadow-xs">
            <BadgeIcon name={badge.icon} size={48} />
          </div>
        ) : (
          <div className="relative mx-auto flex h-24 w-24 items-center justify-center rounded-full border border-[#E7DCCF] bg-[#FFF8F0] text-[#3B2F2F]/30">
            <BadgeIcon name={badge.icon} size={44} />
            <span className="absolute bottom-0 right-0 flex h-7 w-7 items-center justify-center rounded-full border border-[#E7DCCF] bg-[#FFFCF7] text-[#3B2F2F]/50">
              <Lock className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
        )}

        <p className="mt-4 text-sm text-[#3B2F2F]/70">{badge.description}</p>

        <div className="mt-4 inline-flex rounded-full border border-[#E7DCCF] bg-[#FFF8F0] px-3 py-1 text-xs font-semibold text-[#3B2F2F]/70">
          {categoryLabel}
        </div>

        {badge.isUnlocked ? (
          <div className="mt-5 rounded-xl border border-[#BBF7D0] bg-[#DCFCE7] p-4">
            <p className="flex items-center justify-center gap-1.5 text-sm font-semibold text-[#65A30D]">
              <Check className="h-4 w-4" aria-hidden="true" />
              Unlocked
              {badge.unlockedAt ? ` on ${formatFullDate(badge.unlockedAt)}` : ""}
            </p>
          </div>
        ) : (
          <div className="mt-5 rounded-xl border border-[#E7DCCF] bg-[#FFF8F0] p-4 text-left">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-[#3B2F2F]">Progress</p>
              <p className="font-['JetBrains_Mono'] text-xs font-bold tabular-nums text-[#D97706]">
                {percent}%
              </p>
            </div>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#E7DCCF]/50">
              <div
                className="h-full rounded-full bg-[#D97706] transition-all duration-500"
                style={{ width: `${percent}%` }}
              />
            </div>
            <p className="mt-2 font-['JetBrains_Mono'] text-[11px] font-bold tabular-nums text-[#3B2F2F]/60">
              {formatBadgeProgress(
                badge.key,
                badge.currentValue,
                badge.targetValue,
              )}
            </p>
          </div>
        )}

        <div className="mt-6">
          <Button variant="primary" className="w-full" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </Modal>
  );
}

export default BadgeDetailModal;
