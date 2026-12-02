import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ImagePlus,
  Loader2,
  UserRound,
} from "lucide-react";
import Modal from "../ui/Modal.jsx";
import api from "../../utils/api.js";
import useToastStore from "../../stores/toastStore.js";
import useUserStore from "../../stores/userStore.js";
import { getAvatarSrc } from "../../utils/avatars.js";

const USERNAME_PATTERN = /^[A-Za-z0-9_]{3,20}$/;
const IMAGEKIT_UPLOAD_URL = "https://upload.imagekit.io/api/v1/files/upload";
const MAX_FILE_SIZE = 5 * 1024 * 1024;

async function uploadAvatarFile(file) {
  const { data: auth } = await api.get("/api/user/me/avatar-upload-auth");
  const formData = new FormData();
  formData.append("file", file);
  formData.append("fileName", file.name);
  formData.append("publicKey", auth.publicKey);
  formData.append("signature", auth.signature);
  formData.append("expire", String(auth.expire));
  formData.append("token", auth.token);

  const response = await fetch(IMAGEKIT_UPLOAD_URL, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    throw new Error("Image upload failed");
  }

  const data = await response.json();

  if (!data?.url) {
    throw new Error("Image upload failed");
  }

  return data.url;
}

function EditProfileModal({ user, onClose, onUserUpdated }) {
  const [username, setUsername] = useState(user?.name || "");
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const fileInputRef = useRef(null);
  const addToast = useToastStore((state) => state.addToast);
  const fetchUser = useUserStore((state) => state.fetchUser);

  const currentAvatarUrl = getAvatarSrc(user?.avatar) || "";
  const currentUsername = user?.name || "";
  const initial = user?.name?.trim()?.charAt(0)?.toUpperCase() || "U";
  const avatarPreview = previewUrl || currentAvatarUrl;

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError("Image must be under 5MB.");
      event.target.value = "";
      return;
    }

    setError("");
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleClearSelection = () => {
    setSelectedFile(null);
    setPreviewUrl("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    const nextUsername = username.trim();

    if (!USERNAME_PATTERN.test(nextUsername)) {
      setError(
        "Username must be 3-20 characters and use only letters, numbers, or underscores.",
      );
      return;
    }

    const usernameChanged = nextUsername !== currentUsername;

    if (!usernameChanged && !selectedFile) {
      onClose();
      return;
    }

    setIsSaving(true);

    try {
      if (selectedFile) {
        const uploadedUrl = await uploadAvatarFile(selectedFile);
        await api.put("/api/user/me/avatar", { avatar: uploadedUrl });
      }

      if (usernameChanged) {
        await api.put("/api/user/me", { username: nextUsername });
      }

      await fetchUser();
      onUserUpdated?.();
      addToast("Profile updated", "success");
      onClose();
    } catch (saveError) {
      await fetchUser();
      const message =
        saveError.response?.data?.message ||
        saveError.message ||
        "Unable to update profile";
      setError(message);
      addToast(message, "error");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal isOpen onClose={onClose} title="Edit Profile">
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <div>
          <label
            htmlFor="profile-username"
            className="flex items-center gap-2 text-sm font-semibold text-[#3B2F2F]"
          >
            <UserRound size={16} className="text-[#B45309]" aria-hidden="true" />
            Username
          </label>
          <input
            id="profile-username"
            type="text"
            autoFocus
            maxLength={20}
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            placeholder="Scholar name"
            className="mt-2 w-full rounded-xl border border-[#E7DCCF] bg-[#FFF8F0] px-3.5 py-2.5 text-sm font-medium text-[#3B2F2F] outline-none transition-colors placeholder:text-[#7C6A5D]/60 focus:border-[#D97706]"
          />
          <p className="mt-1.5 text-xs text-[#7C6A5D]">
            3-20 characters. Letters, numbers, and underscores only.
          </p>
        </div>

        <div>
          <label
            htmlFor="profile-avatar"
            className="flex items-center gap-2 text-sm font-semibold text-[#3B2F2F]"
          >
            <ImagePlus
              size={16}
              className="text-[#B45309]"
              aria-hidden="true"
            />
            Profile Picture
          </label>

          <div className="mt-2 flex items-center gap-4 rounded-2xl border border-[#E7DCCF] bg-[#FFF8F0] p-3">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-badge text-2xl font-bold text-white">
              {avatarPreview ? (
                <img
                  src={avatarPreview}
                  alt="Profile preview"
                  className="h-full w-full object-cover"
                />
              ) : (
                <span>{initial}</span>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isSaving}
                className="inline-flex items-center gap-2 rounded-lg border border-[#E7DCCF] bg-[#FFFCF7] px-3 py-2 text-sm font-semibold text-[#3B2F2F] transition-colors hover:border-[#D97706]/40 hover:bg-[#FFF1D6] active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <ImagePlus size={15} aria-hidden="true" />
                {selectedFile ? "Choose different image" : "Upload image"}
              </button>
              <p className="mt-1.5 truncate text-xs text-[#7C6A5D]">
                {selectedFile
                  ? `${selectedFile.name} (${(selectedFile.size / 1024 / 1024).toFixed(1)} MB)`
                  : "JPG, PNG, GIF, or WebP. Max 5MB."}
              </p>
              {selectedFile ? (
                <button
                  type="button"
                  onClick={handleClearSelection}
                  disabled={isSaving}
                  className="mt-1 text-xs font-semibold text-[#B45309] hover:underline disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Keep current picture
                </button>
              ) : null}
            </div>
          </div>

          <input
            ref={fileInputRef}
            id="profile-avatar"
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {error ? (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
            <AlertCircle
              size={16}
              className="mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <span>{error}</span>
          </div>
        ) : null}

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="rounded-xl border border-[#E7DCCF] bg-[#FFF8F0] px-4 py-2.5 text-sm font-semibold text-[#3B2F2F] transition-colors hover:bg-[#FFF1D6] active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#D97706] px-4 py-2.5 text-sm font-semibold text-white shadow-warm transition-colors hover:bg-[#B45309] active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSaving ? (
              <Loader2 size={16} className="animate-spin" aria-hidden="true" />
            ) : null}
            {isSaving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default EditProfileModal;
