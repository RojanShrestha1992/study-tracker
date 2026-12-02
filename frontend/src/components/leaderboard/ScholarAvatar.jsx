import { UserRound } from "lucide-react";
import { getAvatarSrc } from "../../utils/avatars.js";

function ScholarAvatar({ scholar, className = "" }) {
  const src = getAvatarSrc(scholar?.avatar);
  const initial = scholar?.username?.trim()?.charAt(0)?.toUpperCase();

  return (
    <div
      className={`flex items-center justify-center overflow-hidden bg-[#FFF8F0] font-bold text-[#3B2F2F] ${className}`}
    >
      {src ? (
        <img
          src={src}
          alt={scholar?.username || "Scholar avatar"}
          className="h-full w-full object-cover"
        />
      ) : initial ? (
        <span aria-hidden="true">{initial}</span>
      ) : (
        <UserRound className="h-1/2 w-1/2" aria-hidden="true" />
      )}
    </div>
  );
}

export default ScholarAvatar;
