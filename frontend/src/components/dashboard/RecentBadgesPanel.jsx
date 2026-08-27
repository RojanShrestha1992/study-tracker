import EmptyState from "../ui/EmptyState.jsx";
import { Link } from "react-router-dom";
import IconSymbol from "../ui/IconSymbol.jsx";

function RecentBadgesPanel({ badges }) {
  const safe = Array.isArray(badges) ? badges.slice(0, 4) : [];

  return (
    <div className="rounded-2xl border border-sand bg-surface shadow-warm p-6">
      <div className="flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-espresso font-semibold">
          <IconSymbol symbol="🏆" size={18} />
          Recent Badges
        </h3>
        <Link
          to="/achievements"
          className="text-primary text-sm hover:underline"
        >
          View All →
        </Link>
      </div>

      {safe.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            icon="🏆"
            title="No badges yet"
            description="Complete sessions and tasks to unlock your first badge."
          />
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-3">
          {safe.map((b) => (
            <div key={b.key || b._id || b.name} className="text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gradient-badge">
                <IconSymbol symbol={b.icon} size={26} className="text-white" />
              </div>
              <div className="mt-2 truncate text-xs text-espresso">
                {b.name}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default RecentBadgesPanel;
