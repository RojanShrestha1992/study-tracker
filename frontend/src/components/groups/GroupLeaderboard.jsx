import { Award, Crown, Medal, Users } from "lucide-react";
import InitialAvatar from "../ui/InitialAvatar.jsx";

const PODIUM_STYLES = {
  1: {
    icon: Crown,
    height: "h-32",
    gradient: "from-[#D97706] via-[#FACC15] to-[#FDE68A]",
    ring: "ring-[#FACC15]",
    label: "text-[#B45309]",
  },
  2: {
    icon: Medal,
    height: "h-24",
    gradient: "from-[#64748B] via-[#94A3B8] to-[#CBD5E1]",
    ring: "ring-[#94A3B8]",
    label: "text-[#475569]",
  },
  3: {
    icon: Award,
    height: "h-20",
    gradient: "from-[#9A3412] via-[#B45309] to-[#F97316]",
    ring: "ring-[#B45309]",
    label: "text-[#9A3412]",
  },
};

function getMemberId(entry) {
  return entry?._id || entry?.id;
}

function getUser(member) {
  return member?.user || {};
}

function getMinutes(member) {
  return Number(member?.weeklyStudyMinutes || 0);
}

function formatTime(minutes) {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return `${hours}h ${remainingMinutes}m`;
}

function GroupLeaderboard({ members, currentUserId }) {
  const sorted = [...(members || [])].sort(
    (first, second) => getMinutes(second) - getMinutes(first),
  )
  const podiumEntries = [
    { entry: sorted[1], order: 2 },
    { entry: sorted[0], order: 1 },
    { entry: sorted[2], order: 3 },
  ].filter((item) => item.entry)

  if (!sorted.length) {
    return (
      <section className="rounded-3xl border border-[#E7DCCF] bg-[#FFFCF7] p-6 shadow-warm">
        <div className="flex items-center gap-3 text-sm text-[#7C6A5D]">
          <Users size={18} aria-hidden="true" />
          Members will appear here once they join.
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-3xl border border-[#E7DCCF] bg-[#FFFCF7] p-6 shadow-warm">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#3B2F2F]">Group leaderboard</h2>
          <p className="mt-1 text-xs text-[#7C6A5D]">
            Ranked by study time contributed this week
          </p>
        </div>
        <span className="rounded-full bg-[#FEF3C7] px-3 py-1 text-xs font-bold text-[#B45309]">
          Live
        </span>
      </div>

      {podiumEntries.length === 3 ? (
        <div className="mt-6 grid items-end gap-4 md:grid-cols-3">
          {podiumEntries.map(({ entry, order }) => {
            const style = PODIUM_STYLES[order];
            const Icon = style.icon;
            const user = getUser(entry);
            const isCurrentUser =
              String(user._id || user.id || "") === String(currentUserId || "");

            return (
              <div key={getMemberId(entry)} className="text-center">
                <div
                  className={`mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-full bg-[#FFF8F0] ring-4 ${style.ring}`}
                >
                  <InitialAvatar
                    avatar={user.avatar}
                    name={user.name}
                    size={48}
                  />
                </div>
                <p className="truncate font-semibold text-[#3B2F2F]">
                  {user.name || "Member"}
                  {isCurrentUser ? " (You)" : ""}
                </p>
                <p className="truncate text-xs text-[#7C6A5D]">
                  Level {user.level || 1}
                </p>
                <p
                  className={`mt-1 font-['JetBrains_Mono'] text-sm font-bold tabular-nums ${style.label}`}
                >
                  {formatTime(getMinutes(entry))}
                </p>
                <div
                  className={`mt-3 flex ${style.height} flex-col items-center justify-end rounded-t-2xl bg-gradient-to-t ${style.gradient} px-3 py-4 text-white`}
                >
                  <Icon size={30} aria-hidden="true" />
                  <span className="mt-2 font-['JetBrains_Mono'] text-2xl font-bold tabular-nums">
                    {order}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {sorted.slice(0, 3).map((entry, index) => {
            const user = getUser(entry);
            return (
              <div
                key={getMemberId(entry)}
                className="flex items-center gap-3 rounded-2xl border border-[#E7DCCF] bg-[#FFF8F0] p-3"
              >
                <span
                  className={`font-['JetBrains_Mono'] text-lg font-bold tabular-nums ${PODIUM_STYLES[index + 1].label}`}
                >
                  #{index + 1}
                </span>
                <InitialAvatar avatar={user.avatar} name={user.name} size={32} />
                <p className="min-w-0 flex-1 truncate text-sm font-semibold text-[#3B2F2F]">
                  {user.name || "Member"}
                </p>
                <p className="font-['JetBrains_Mono'] text-xs font-bold tabular-nums text-[#B45309]">
                  {formatTime(getMinutes(entry))}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {sorted.length > 3 ? (
        <div className="mt-6 space-y-2 border-t border-[#E7DCCF] pt-5">
          {sorted.slice(3).map((entry, index) => {
            const user = getUser(entry);
            const isCurrentUser =
              String(user._id || user.id || "") === String(currentUserId || "");
            return (
              <div
                key={getMemberId(entry)}
                className={`flex items-center gap-3 rounded-2xl border p-3 ${
                  isCurrentUser
                    ? "border-[#D97706] bg-[#FEF3C7]/70"
                    : "border-[#E7DCCF] bg-[#FFF8F0]"
                }`}
              >
                <span className="font-['JetBrains_Mono'] text-sm font-bold tabular-nums text-[#7C6A5D]">
                  #{index + 4}
                </span>
                <InitialAvatar avatar={user.avatar} name={user.name} size={32} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-[#3B2F2F]">
                    {user.name || "Member"}
                    {isCurrentUser ? " (You)" : ""}
                  </p>
                  <p className="font-['JetBrains_Mono'] text-xs tabular-nums text-[#7C6A5D]">
                    Level {user.level || 1}
                  </p>
                </div>
                <p className="font-['JetBrains_Mono'] text-sm font-bold tabular-nums text-[#B45309]">
                  {formatTime(getMinutes(entry))}
                </p>
              </div>
            );
          })}
        </div>
      ) : null}
    </section>
  );
}

export default GroupLeaderboard;
