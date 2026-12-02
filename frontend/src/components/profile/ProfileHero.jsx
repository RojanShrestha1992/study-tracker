import { Calendar, Camera, Pencil } from "lucide-react";
import { getLevelInfo } from "../../utils/leveling.js";
import { getAvatarSrc } from "../../utils/avatars.js";

function formatMemberSince(dateString) {
  if (!dateString) return "Recently joined";

  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "Recently joined";

  return date.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
}

function ProfileHero({ user, onEdit }) {
  const levelInfo = user?.levelInfo || getLevelInfo(user?.totalXP || 0);
  const avatarSrc = getAvatarSrc(user?.avatar);
  const initial = user?.name?.trim()?.charAt(0)?.toUpperCase() || "U";
  const totalXP = Number(user?.totalXP || 0);
  const currentLevelXP = Number(levelInfo.currentLevelXP || 0);
  const nextLevelXP = Number(levelInfo.nextLevelXP || 0);
  const previousLevelXP = Math.max(0, totalXP - currentLevelXP);
  const levelRange = Math.max(1, nextLevelXP - previousLevelXP);
  const progress = Math.min(
    100,
    Math.max(0, Number(levelInfo.progress || 0)),
  );
  const xpNeeded = Math.max(0, Number(levelInfo.xpNeededForNext || 0));
  const isMaxLevel = xpNeeded === 0 && progress >= 100;
  const nextLevel = Number(levelInfo.level || 1) + 1;

  return (
    <section className="rounded-3xl border border-[#E7DCCF] bg-[#FFFCF7] p-6 shadow-warm sm:p-8">
      <div className="flex flex-col items-center gap-6 text-center sm:flex-row sm:items-start sm:text-left">
        <button
          type="button"
          onClick={onEdit}
          aria-label="Edit profile"
          className="group relative h-28 w-28 shrink-0 overflow-hidden rounded-full bg-gradient-badge shadow-warm-lg transition-transform active:scale-95 sm:h-32 sm:w-32"
        >
          {avatarSrc ? (
            <img
              src={avatarSrc}
              alt=""
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-5xl font-bold text-white">
              {initial}
            </span>
          )}
          <span className="absolute inset-0 flex items-center justify-center bg-[#3B2F2F]/55 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
            <Camera size={26} aria-hidden="true" />
          </span>
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <h1 className="truncate text-3xl font-bold tracking-tight text-[#3B2F2F] sm:text-4xl">
                {user?.name || "Student"}
              </h1>
              <div className="mt-2 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                <span className="rounded-full bg-[#FFF1D6] px-3 py-1 text-xs font-semibold text-[#B45309]">
                  Level {levelInfo.level} {levelInfo.title}
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7C6A5D]">
                  <Calendar size={14} aria-hidden="true" />
                  Member since {formatMemberSince(user?.createdAt)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onEdit}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-[#E7DCCF] bg-[#FFF8F0] px-3.5 py-2 text-sm font-semibold text-[#3B2F2F] transition-colors hover:border-[#D97706]/40 hover:bg-[#FFF1D6] active:scale-95"
            >
              <Pencil size={15} aria-hidden="true" />
              Edit Profile
            </button>
          </div>

          <div className="mt-6">
            <div className="mb-2 flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#7C6A5D]">
                  Level Progression
                </p>
                <p className="mt-0.5 font-['JetBrains_Mono'] text-sm tabular-nums text-[#3B2F2F]">
                  {isMaxLevel
                    ? "MAX"
                    : `${currentLevelXP.toLocaleString()} / ${levelRange.toLocaleString()} XP`}
                </p>
              </div>
              <span className="font-['JetBrains_Mono'] text-xs tabular-nums text-[#7C6A5D]">
                {Math.round(progress)}%
              </span>
            </div>

            <div className="h-3 overflow-hidden rounded-full bg-[#E7DCCF]">
              <div
                className="h-full rounded-full bg-gradient-xp transition-[width] duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>

            <p className="mt-2 text-xs text-[#7C6A5D]">
              {isMaxLevel
                ? "Max level reached"
                : `${xpNeeded.toLocaleString()} XP to Level ${nextLevel}`}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export default ProfileHero;
