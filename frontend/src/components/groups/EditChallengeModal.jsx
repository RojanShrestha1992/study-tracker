import { useState } from "react";
import { Target } from "lucide-react";
import Button from "../ui/Button.jsx";
import Modal from "../ui/Modal.jsx";

const inputClass =
  "w-full rounded-2xl border border-[#E7DCCF] bg-[#FFF8F0] px-4 py-2.5 text-sm text-[#3B2F2F] outline-none transition focus:border-[#D97706] focus:ring-2 focus:ring-[#FACC15]/40";

function toDateInputValue(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 10);
}

function EditChallengeModal({ challenge, onClose, onSubmit, onEnd }) {
  const [title, setTitle] = useState(challenge?.title || "");
  const [targetHours, setTargetHours] = useState(challenge?.targetHours || 1);
  const [rewardXP, setRewardXP] = useState(challenge?.rewardXP || 500);
  const [endDate, setEndDate] = useState(() =>
    toDateInputValue(challenge?.endDate),
  );
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!title.trim() || saving) return;

    setSaving(true);
    const updated = await onSubmit({
      title: title.trim(),
      targetHours: Number(targetHours),
      rewardXP: Number(rewardXP),
      endDate,
    });
    setSaving(false);
    if (updated) onClose();
  };

  const handleEnd = async () => {
    if (saving) return;
    setSaving(true);
    const ended = await onEnd();
    setSaving(false);
    if (ended) onClose();
  };

  return (
    <Modal isOpen onClose={onClose} title="Edit group challenge">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center gap-3 rounded-2xl bg-[#FFF8F0] p-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#D97706]">
            <Target size={18} aria-hidden="true" />
          </span>
          <p className="text-xs leading-5 text-[#7C6A5D]">
            Adjust the goal, deadline, or reward. Progress already contributed
            stays with the group.
          </p>
        </div>

        <label className="block space-y-2">
          <span className="text-sm font-semibold text-[#3B2F2F]">Goal</span>
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={100}
            required
            className={inputClass}
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="block space-y-2">
            <span className="text-sm font-semibold text-[#3B2F2F]">
              Target hours
            </span>
            <input
              type="number"
              min="1"
              value={targetHours}
              onChange={(event) => setTargetHours(event.target.value)}
              required
              className={`${inputClass} font-['JetBrains_Mono'] tabular-nums`}
            />
          </label>
          <label className="block space-y-2">
            <span className="text-sm font-semibold text-[#3B2F2F]">
              Reward XP
            </span>
            <input
              type="number"
              min="50"
              value={rewardXP}
              onChange={(event) => setRewardXP(event.target.value)}
              required
              className={`${inputClass} font-['JetBrains_Mono'] tabular-nums`}
            />
          </label>
        </div>

        <label className="block space-y-2">
          <span className="text-sm font-semibold text-[#3B2F2F]">
            Deadline
          </span>
          <input
            type="date"
            value={endDate}
            onChange={(event) => setEndDate(event.target.value)}
            required
            className={inputClass}
          />
        </label>

        <div className="flex flex-col gap-3 border-t border-[#E7DCCF] pt-4 sm:flex-row sm:justify-between">
          <Button
            variant="danger"
            onClick={handleEnd}
            disabled={saving}
            className="sm:min-w-40"
          >
            End Challenge Early
          </Button>
          <div className="flex gap-3">
            <Button variant="ghost" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving || !title.trim()}>
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}

export default EditChallengeModal;
