export const AVATARS = {
  avatar1: "🧑‍🎓",
  avatar2: "👩‍🎓",
  avatar3: "🧑‍💻",
  avatar4: "👨‍🔬",
  avatar5: "👩‍🔬",
  avatar6: "🧑‍🏫",
  avatar7: "👨‍💼",
  avatar8: "👩‍💼",
};

export const getAvatar = (avatarKey) => AVATARS[avatarKey] || AVATARS.avatar1;

// Returns a display-ready src for an uploaded avatar image. Applies an ImageKit
// resize transformation so avatars load fast and avoid serving huge originals
// (very large images can fail with a 400 when served directly).
export const getAvatarSrc = (avatar) => {
  if (typeof avatar === "string" && avatar.startsWith("http")) {
    if (avatar.includes("ik.imagekit.io")) {
      const separator = avatar.includes("?") ? "&" : "?";
      return `${avatar}${separator}tr=w-200,h-200`;
    }
    return avatar;
  }
  return null;
};
