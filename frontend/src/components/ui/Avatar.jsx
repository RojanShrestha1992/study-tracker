import { getAvatar, getAvatarSrc } from "../../utils/avatars.js";

// Renders a user's avatar. If the avatar is an uploaded image URL it shows the
// image (rounded), otherwise it falls back to the preset emoji.
function Avatar({ avatar, size = 20, className = "", fill = false }) {
  const src = getAvatarSrc(avatar);

  if (src) {
    return (
      <img
        src={src}
        alt=""
        className={`rounded-full object-cover ${fill ? "h-full w-full" : ""} ${className}`}
        style={fill ? undefined : { width: size, height: size }}
      />
    );
  }

  return (
    <span
      className={className}
      style={{ fontSize: size, lineHeight: 1 }}
      aria-hidden="true"
    >
      {getAvatar(avatar)}
    </span>
  );
}

export default Avatar;
