import { useState } from "react";
import { RotateCcw, Trash2 } from "lucide-react";
import Button from "../ui/Button.jsx";
import Modal from "../ui/Modal.jsx";

const inputClass =
  "w-full rounded-2xl border border-[#E7DCCF] bg-[#FFF8F0] px-4 py-2.5 text-sm text-[#3B2F2F] outline-none transition focus:border-[#D97706] focus:ring-2 focus:ring-[#FACC15]/40";

function GroupSettingsModal({
  group,
  canDisband,
  onClose,
  onSubmit,
  onRegenerate,
  onDisband,
}) {
  const [name, setName] = useState(group?.name || "");
  const [description, setDescription] = useState(group?.description || "");
  const [saving, setSaving] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [disbanding, setDisbanding] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!name.trim() || saving) return;

    setSaving(true);
    const updated = await onSubmit({
      name: name.trim(),
      description: description.trim(),
    });
    setSaving(false);
    if (updated) onClose();
  };

  const handleRegenerate = async () => {
    if (regenerating) return;
    setRegenerating(true);
    await onRegenerate();
    setRegenerating(false);
  };

  const handleDisband = async () => {
    if (disbanding) return;
    const confirmed = window.confirm(
      `Disband ${group?.name || "this group"}? This permanently deletes all members, messages, and challenges.`,
    );
    if (!confirmed) return;

    setDisbanding(true);
    const disbanded = await onDisband();
    setDisbanding(false);
    if (disbanded) onClose();
  };

  return (
    <Modal isOpen onClose={onClose} title="Group settings">
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block space-y-2">
          <span className="text-sm font-semibold text-[#3B2F2F]">
            Group name
          </span>
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={80}
            required
            className={inputClass}
          />
        </label>

        <label className="block space-y-2">
          <span className="text-sm font-semibold text-[#3B2F2F]">
            Description
          </span>
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            maxLength={300}
            rows={3}
            className={`${inputClass} resize-none`}
          />
        </label>

        <div className="rounded-2xl border border-[#E7DCCF] bg-[#FFF8F0] p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#7C6A5D]">
            Invite code
          </p>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <span className="font-['JetBrains_Mono'] text-lg font-bold uppercase tabular-nums tracking-[0.2em] text-[#B45309]">
              {group?.inviteCode}
            </span>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleRegenerate}
              disabled={regenerating}
            >
              <RotateCcw size={14} className="mr-1.5 inline" aria-hidden="true" />
              {regenerating ? "Regenerating..." : "Regenerate"}
            </Button>
          </div>
          <p className="mt-2 text-xs text-[#7C6A5D]">
            The previous invite code will stop working immediately.
          </p>
        </div>

        {canDisband ? (
          <div className="rounded-2xl border border-[#EF4444]/40 bg-[#EF4444]/5 p-4">
            <div className="flex items-center gap-2 text-sm font-bold text-[#B91C1C]">
              <Trash2 size={16} aria-hidden="true" />
              Danger zone
            </div>
            <p className="mt-2 text-xs leading-5 text-[#7C6A5D]">
              Disbanding permanently deletes the group. This cannot be undone.
            </p>
            <Button
              variant="danger"
              size="sm"
              onClick={handleDisband}
              disabled={disbanding}
              className="mt-3"
            >
              {disbanding ? "Disbanding..." : "Disband group"}
            </Button>
          </div>
        ) : null}

        <div className="flex justify-end gap-3 border-t border-[#E7DCCF] pt-4">
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving || !name.trim()}>
            {saving ? "Saving..." : "Save changes"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export default GroupSettingsModal;
