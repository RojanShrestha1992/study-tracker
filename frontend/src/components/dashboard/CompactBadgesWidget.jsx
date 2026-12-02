import { Award } from "lucide-react";
import { Link } from "react-router-dom";
import IconSymbol from "../ui/IconSymbol.jsx";

function CompactBadgesWidget({ badges }) {
  const safe = Array.isArray(badges) ? badges.slice(0, 6) : [];

  return (
    <div className="rounded-2xl border border-[#E7DCCF] bg-[#FFFCF7] p-5 shadow-xs">
      <div className="flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-sm font-bold text-[#3B2F2F]">
          <Award className="h-4 w-4 text-[#D97706]" />
          Recent Badges
        </h3>
        <Link
          to="/achievements"
          className="text-xs font-semibold text-[#D97706] hover:text-[#B45309] hover:underline"
        >
          View all
        </Link>
      </div>

      {safe.length === 0 ? (
        <div className="mt-3 flex items-center gap-3 rounded-xl border border-dashed border-[#E7DCCF] bg-[#FFF8F0] px-3 py-3">
          <Award className="h-5 w-5 text-[#3B2F2F]/30" />
          <p className="text-xs text-[#3B2F2F]/50">
            No badges yet. Complete sessions to unlock your first.
          </p>
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          {safe.map((badge) => (
            <div
              key={badge.key || badge._id || badge.name}
              className="flex items-center gap-2 rounded-xl border border-[#E7DCCF] bg-[#FFF8F0] px-2.5 py-1.5"
              title={badge.name}
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-badge">
                <IconSymbol
                  symbol={badge.icon}
                  size={15}
                  className="text-white"
                />
              </div>
              <span className="max-w-[110px] truncate text-xs font-medium text-[#3B2F2F]">
                {badge.name}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default CompactBadgesWidget;
