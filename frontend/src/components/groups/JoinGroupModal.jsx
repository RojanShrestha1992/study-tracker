import { useState } from "react";
import Modal from "../ui/Modal.jsx";
import Button from "../ui/Button.jsx";

const inputClass =
  "w-full rounded-2xl border border-[#E7DCCF] bg-[#FFF8F0] px-4 py-2.5 text-sm text-[#3B2F2F] outline-none transition focus:border-[#D97706] focus:ring-2 focus:ring-[#FACC15]/40";

function JoinGroupModal({ onClose, onSubmit }) {
  const [code, setCode] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const inviteCode = code.trim().toUpperCase();
    if (inviteCode.length !== 6 || saving) return;

    setSaving(true);
    const joined = await onSubmit(inviteCode);
    setSaving(false);
    if (joined) {
      onClose();
    }
  };

  return (
    <Modal isOpen onClose={onClose} title="Join a study group">
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block space-y-2">
          <span className="text-sm font-semibold text-[#3B2F2F]">
            Invite code
          </span>
          <input
            value={code}
            onChange={(event) =>
              setCode(event.target.value.toUpperCase().replace(/[^A-F0-9]/g, ""))
            }
            maxLength={6}
            required
            placeholder="A1B2C3"
            className={`${inputClass} font-['JetBrains_Mono'] uppercase tracking-[0.3em]`}
          />
          <span className="text-xs text-[#7C6A5D]">
            Ask a group owner or admin for their 6-character invite code.
          </span>
        </label>

        <div className="flex justify-end gap-3 pt-2">
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving || code.trim().length !== 6}>
            {saving ? "Joining..." : "Join group"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export default JoinGroupModal;
