import { useEffect } from "react";
import useSettingsStore from "../../stores/settingsStore.js";
import { playSound } from "../../utils/sounds.js";
import IconSymbol from "../ui/IconSymbol.jsx";

function XPPopup({ data, onClose }) {
  const soundEnabled = useSettingsStore((s) => s.settings.soundEnabled);

  useEffect(() => {
    playSound("xpEarned", soundEnabled);

    if (data.leveledUp) {
      setTimeout(() => playSound("levelUp", soundEnabled), 500);
    }
  }, [soundEnabled, data.leveledUp]);

  useEffect(() => {
    const timer = window.setTimeout(onClose, 4000);
    return () => window.clearTimeout(timer);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4">
      <div className="w-full max-w-sm rounded-3xl bg-gradient-badge p-8 text-center text-white shadow-2xl">
        <p className="text-5xl font-bold">+{data.xpEarned} XP</p>
        {data.bonusXP > 0 && (
          <p className="mt-3 flex items-center justify-center gap-1 text-sm text-amber-50">
            Includes +{data.bonusXP} bonus <IconSymbol symbol="🎉" size={16} />
          </p>
        )}
        <p className="mt-4 flex items-center justify-center gap-1 text-lg">
          Great work! Keep it up <IconSymbol symbol="🔥" size={18} />
        </p>
        {data.leveledUp && (
          <div className="mt-4 rounded-2xl bg-amber-100/20 p-3 text-sm text-amber-50">
            <span className="inline-flex items-center gap-1">
              <IconSymbol symbol="🎉" size={16} /> LEVEL UP! Now Level{" "}
              {data.newLevel} {data.newLevelTitle}
            </span>
          </div>
        )}
        <button
          type="button"
          onClick={onClose}
          className="mt-6 rounded-xl bg-white/20 px-4 py-2 font-semibold text-white hover:bg-white/30"
        >
          Continue
        </button>
      </div>
    </div>
  );
}

export default XPPopup;
