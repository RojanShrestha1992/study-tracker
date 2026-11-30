import { useEffect, useRef, useState } from "react";
import Modal from "../ui/Modal.jsx";
import api from "../../utils/api.js";
import useToastStore from "../../stores/toastStore.js";
import useUserStore from "../../stores/userStore.js";
import IconSymbol from "../ui/IconSymbol.jsx";
import { getAvatarSrc } from "../../utils/avatars.js";

const IMAGEKIT_UPLOAD_URL = "https://upload.imagekit.io/api/v1/files/upload";
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

function AvatarModal({ isOpen, onClose, currentAvatar, onUpdate }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);
  const addToast = useToastStore((state) => state.addToast);
  const fetchUser = useUserStore((state) => state.fetchUser);

  // Clean up the object URL when the modal closes.
  useEffect(() => {
    if (!isOpen) {
      setSelectedFile(null);
      setPreviewUrl("");
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      addToast("Please choose an image file", "error");
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      addToast("Image must be under 5MB", "error");
      return;
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    try {
      setUploading(true);

      // 1. Get ImageKit auth params from the backend.
      const { data: auth } = await api.get("/api/user/me/avatar-upload-auth");

      // 2. Upload the file directly to ImageKit.
      const formData = new FormData();
      formData.append("file", selectedFile);
      formData.append("fileName", selectedFile.name);
      formData.append("publicKey", auth.publicKey);
      formData.append("signature", auth.signature);
      formData.append("expire", String(auth.expire));
      formData.append("token", auth.token);

      const uploadResponse = await fetch(IMAGEKIT_UPLOAD_URL, {
        method: "POST",
        body: formData,
      });

      if (!uploadResponse.ok) {
        throw new Error("Image upload failed");
      }

      const uploadData = await uploadResponse.json();

      // 3. Save the returned URL as the user's avatar.
      await api.put("/api/user/me/avatar", { avatar: uploadData.url });
      addToast("Profile picture updated!", "success");
      onUpdate?.();
      await fetchUser();
      onClose();
    } catch (error) {
      addToast(
        error.response?.data?.message ||
          error.message ||
          "Unable to upload image",
        "error",
      );
    } finally {
      setUploading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Upload Profile Picture">
      <div className="flex flex-col items-center gap-5">
        {/* Preview */}
        <div className="flex h-32 w-32 items-center justify-center overflow-hidden rounded-full bg-gradient-badge text-6xl shadow-warm-lg">
          {previewUrl ? (
            <img
              src={previewUrl}
              alt="Profile preview"
              className="h-full w-full object-cover"
            />
          ) : getAvatarSrc(currentAvatar) ? (
            <img
              src={getAvatarSrc(currentAvatar)}
              alt="Current profile"
              className="h-full w-full object-cover"
            />
          ) : (
            <span>📷</span>
          )}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="w-full rounded-xl border border-sand bg-cream px-4 py-3 text-sm font-semibold text-espresso transition-colors hover:border-primary hover:bg-primary/5 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span className="inline-flex items-center justify-center gap-2">
            <IconSymbol symbol="🖼️" size={16} />
            {selectedFile ? "Choose a different image" : "Choose an image"}
          </span>
        </button>

        {selectedFile && (
          <p className="text-sm text-warmgray">
            {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(1)}{" "}
            MB)
          </p>
        )}

        <button
          type="button"
          onClick={handleUpload}
          disabled={!selectedFile || uploading}
          className="w-full rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white shadow-warm transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
        >
          {uploading ? "Uploading..." : "Upload Picture"}
        </button>
      </div>
    </Modal>
  );
}

export default AvatarModal;
