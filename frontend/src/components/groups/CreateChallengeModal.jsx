import { useState } from "react";
import Modal from "../ui/Modal.jsx";
import Button from "../ui/Button.jsx";

const inputClass =
  "w-full rounded-2xl border border-[#E7DCCF] bg-[#FFF8F0] px-4 py-2.5 text-sm text-[#3B2F2F] outline-none transition focus:border-[#D97706] focus:ring-2 focus:ring-[#FACC15]/40";

function CreateChallengeModal({ onClose, onSubmit }) {
  const [title, setTitle] = useState("");
  const [targetHours, setTargetHours] = useState(10);
  const [durationDays, setDurationDays] = useState(7);
  const [rewardXP, setRewardXP] = useState(500);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!title.trim() || saving) return;

    setSaving(true);
    const created = await onSubmit({
      title: title.trim(),
      targetHours: Number(targetHours),
      durationDays: Number(durationDays),
      rewardXP: Number(rewardXP),
    });
    setSaving(false);
    if (created) {
      onClose();
    }
  };

  return (
    <Modal isOpen onClose={onClose} title="Start a group challenge">
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block space-y-2">
          <span className="text-sm font-semibold text-[#3B2F2F]">Goal</span>
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={100}
            required
            placeholder="Complete 20 hours together"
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
            <span className="text-sm font-semibold text-[#3B2F2F]">Days</span>
            <input
              type="number"
              min="1"
              value={durationDays}
              onChange={(event) => setDurationDays(event.target.value)}
              required
              className={`${inputClass} font-['JetBrains_Mono'] tabular-nums`}
            />
          </label>
        </div>

        <label className="block space-y-2">
          <span className="text-sm font-semibold text-[#3B2F2F]">
            Reward XP
          </span>
          <input
            type="number"
            min="0"
            value={rewardXP}
            onChange={(event) => setRewardXP(event.target.value)}
            required
            className={`${inputClass} font-['JetBrains_Mono'] tabular-nums`}
          />
        </label>

        <div className="flex justify-end gap-3 pt-2">
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving || !title.trim()}>
            {saving ? "Starting..." : "Start challenge"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export default CreateChallengeModal;
