import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  BarChart3,
  BookOpen,
  CheckSquare,
  Clock3,
  Crown,
  Gauge,
  Menu,
  Trophy,
  UserRound,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
import useUserStore from "../../stores/userStore.js";
import useSettingsStore from "../../stores/settingsStore.js";
import Avatar from "../ui/Avatar.jsx";
import HelpMenu from "../common/HelpMenu.jsx";

const links = [
  { to: "/dashboard", label: "Dashboard", icon: BarChart3 },
  { to: "/timer", label: "Timer", icon: Clock3 },
  {
    to: "/tasks",
    label: "Tasks",
    icon: CheckSquare,
    tour: "tasks-nav",
  },
  {
    to: "/subjects",
    label: "Subjects",
    icon: BookOpen,
    tour: "subjects-nav",
  },
  {
    to: "/groups",
    label: "Study Groups",
    icon: Users,
    tour: "groups-nav",
  },
  {
    to: "/achievements",
    label: "Achievements",
    icon: Trophy,
    tour: "rewards-nav",
  },
  { to: "/leaderboard", label: "Leaderboard", icon: Crown },
  { to: "/profile", label: "Profile", icon: UserRound },
  { to: "/settings", label: "Settings", icon: Gauge },
];

function Sidebar() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const user = useUserStore((state) => state.user);
  const clearUser = useUserStore((state) => state.clearUser);
  const soundEnabled = useSettingsStore((s) => s.settings.soundEnabled);
  const toggleSound = useSettingsStore((s) => s.toggleSound);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    clearUser();
    navigate("/login", { replace: true });
  };

  const levelTitle = user?.levelInfo?.title || "Student";
  const displayName = user?.name || "Student";

  return (
    <>
      <button
        type="button"
        className="fixed left-4 top-4 z-40 rounded-lg border border-sand bg-surface p-2 text-espresso active:scale-95 md:hidden"
        onClick={() => setOpen(true)}
      >
        <Menu size={20} aria-hidden="true" />
      </button>
      <aside
        className={`fixed inset-y-0 left-0 z-30 w-64 transform border-r border-sand bg-sidebar text-espresso transition-transform duration-200 md:sticky md:top-0 md:h-screen md:translate-x-0 md:overflow-y-auto ${open ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex h-full flex-col px-4 py-6">
          <div className="mb-6 flex items-center gap-3 px-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-badge font-bold text-white">
              <Zap size={22} aria-hidden="true" />
            </div>
            <div>
              <p className="slackey-regular text-2xl text-espresso">
                StudyMitra
              </p>
              <p className="text-xs text-warmgray">Focus mode</p>
            </div>
          </div>

          <nav className="flex-1 space-y-1">
            {links.map((link) => {
              const Icon = link.icon;
              return (
                <NavLink
                  key={link.to}
                  to={link.to}
                  data-tour={link.tour}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all active:scale-95 ${isActive ? "border-l-4 border-primary bg-primary/10 text-espresso" : "text-warmgray hover:bg-primary-light hover:text-espresso"}`
                  }
                  onClick={() => setOpen(false)}
                >
                  <Icon size={18} aria-hidden="true" />
                  <span>{link.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="mt-4 rounded-2xl border border-sand bg-surface/80 p-4 shadow-warm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-gradient-badge font-semibold text-white">
                <Avatar avatar={user?.avatar} size={20} fill />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-espresso">
                  {displayName}
                </p>
                <p className="text-xs text-warmgray">
                  Level {user?.level ?? 1} {levelTitle}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <HelpMenu compact onAction={() => setOpen(false)} />
                <button
                  type="button"
                  onClick={toggleSound}
                  title={soundEnabled ? "Mute sounds" : "Unmute sounds"}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-warmgray transition-colors hover:bg-primary-light hover:text-primary active:scale-95"
                >
                  {soundEnabled ? (
                    <Volume2 size={17} aria-hidden="true" />
                  ) : (
                    <VolumeX size={17} aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="mt-4 w-full rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-left text-sm text-red-600 transition-colors hover:bg-red-100 active:scale-95"
            >
              Logout
            </button>
          </div>
        </div>
      </aside>
      {open ? (
        <div
          className="fixed inset-0 z-20 bg-black/40 md:hidden"
          onClick={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}

export default Sidebar;
