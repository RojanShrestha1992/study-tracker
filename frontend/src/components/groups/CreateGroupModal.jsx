import { useState } from "react";
import Modal from "../ui/Modal.jsx";
import Button from "../ui/Button.jsx";

const inputClass =
  "w-full rounded-2xl border border-[#E7DCCF] bg-[#FFF8F0] px-4 py-2.5 text-sm text-[#3B2F2F] outline-none transition focus:border-[#D97706] focus:ring-2 focus:ring-[#FACC15]/40";

function CreateGroupModal({ onClose, onSubmit }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName || saving) return;

    setSaving(true);
    const created = await onSubmit({
      name: trimmedName,
      description: description.trim(),
    });
    setSaving(false);
    if (created) {
      onClose();
    }
  };

  return (
    <Modal isOpen onClose={onClose} title="Create a study group">
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block space-y-2">
          <span className="text-sm font-semibold text-[#3B2F2F]">Group name</span>
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={80}
            required
            placeholder="NEET Biology Study Circle"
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
            placeholder="What are you preparing for together?"
            className={`${inputClass} resize-none`}
          />
        </label>

        <div className="flex justify-end gap-3 pt-2">
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving || !name.trim()}>
            {saving ? "Creating..." : "Create group"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export default CreateGroupModal;
