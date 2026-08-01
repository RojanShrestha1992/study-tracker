import { useState } from "react";
import useTimerStore from "../../stores/timerStore.js";
import useToastStore from "../../stores/toastStore.js";

const LOOT = [
  { icon: "🍎", name: "Golden Apple", msg: "+10 focus power!", rarity: "Rare" },
  {
    icon: "🧪",
    name: "XP Potion",
    msg: "Your brain feels smarter.",
    rarity: "Common",
  },
  {
    icon: "🍩",
    name: "Focus Donut",
    msg: "Carbs of pure concentration.",
    rarity: "Common",
  },
  {
    icon: "☕",
    name: "Mega Coffee",
    msg: "+100% wakefulness!",
    rarity: "Common",
  },
  {
    icon: "🪙",
    name: "Dragon Coin",
    msg: "Shiny! Very shiny.",
    rarity: "Uncommon",
  },
  {
    icon: "🕶️",
    name: "Cool Shades",
    msg: "Studying looks cooler now.",
    rarity: "Uncommon",
  },
  {
    icon: "💎",
    name: "Mana Crystal",
    msg: "Focus energy restored!",
    rarity: "Rare",
  },
  {
    icon: "🎩",
    name: "Scholar's Hat",
    msg: "You look 10% wiser.",
    rarity: "Rare",
  },
  {
    icon: "🛡️",
    name: "Distraction Shield",
    msg: "Blocks one notification.",
    rarity: "Epic",
  },
  {
    icon: "⚡",
    name: "Lightning Charge",
    msg: "Instant momentum!",
    rarity: "Epic",
  },
  {
    icon: "🐢",
    name: "Snail Pet",
    msg: "Slow and steady wins.",
    rarity: "Mythic",
  },
  {
    icon: "🦄",
    name: "Unicorn Pen",
    msg: "Writes pure magic.",
    rarity: "Mythic",
  },
];

const RARITY_STYLES = {
  Common: "bg-white/10 text-cream/80",
  Uncommon: "bg-lime-500/20 text-lime-300",
  Rare: "bg-sky-500/20 text-sky-300",
  Epic: "bg-purple-500/20 text-purple-300",
  Mythic: "bg-amber-400/20 text-amber-300",
};

function pickRandomLoot() {
  return LOOT[Math.floor(Math.random() * LOOT.length)];
}

function LootCrateCard() {
  const sessionsToday = useTimerStore((state) => state.sessionsToday);
  const cratesOpened = useTimerStore((state) => state.cratesOpened);
  const openCrate = useTimerStore((state) => state.openCrate);
  const addToast = useToastStore((state) => state.addToast);

  const [isOpening, setIsOpening] = useState(false);
  const [revealed, setRevealed] = useState(null);
  const [history, setHistory] = useState([]);

  const cratesAvailable = Math.max(0, sessionsToday - cratesOpened);
  const canOpen = cratesAvailable > 0 && !isOpening;

  const handleOpen = () => {
    if (!canOpen) return;

    setIsOpening(true);
    setRevealed(null);

    window.setTimeout(() => {
      const ok = openCrate();
      if (ok) {
        const loot = pickRandomLoot();
        setRevealed(loot);
        setHistory((prev) => [loot.icon, ...prev].slice(0, 5));
        addToast(`${loot.icon} ${loot.name}!`, "badge");
      }
      setIsOpening(false);
    }, 700);
  };

  const showCrate = !revealed && !isOpening;
  const allOpened = sessionsToday > 0 && cratesOpened >= sessionsToday;

  return (
    <div className="rounded-2xl border border-primary/20 bg-gradient-hero p-5 shadow-warm">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wide text-primary">
          🎁 Loot Crate
        </span>
        <span className="rounded-full bg-primary-light px-3 py-1 text-xs font-semibold text-primary">
          {cratesOpened}/{sessionsToday} opened
        </span>
      </div>

      {/* Crate / reveal area */}
      <div className="mt-5 flex flex-col items-center rounded-2xl bg-surface p-5 text-center shadow-warm">
        {isOpening ? (
          <>
            <p className="animate-bounce text-6xl">📦</p>
            <p className="mt-3 text-sm font-semibold text-espresso">
              Opening crate...
            </p>
          </>
        ) : revealed ? (
          <>
            <p className="animate-pulse text-6xl">{revealed.icon}</p>
            <span
              className={`mt-3 rounded-full px-3 py-1 text-xs font-bold ${
                RARITY_STYLES[revealed.rarity] || "bg-white/10 text-cream/80"
              }`}
            >
              {revealed.rarity}
            </span>
            <p className="mt-2 text-lg font-bold text-espresso">
              {revealed.name}
            </p>
            <p className="text-sm text-warmgray">{revealed.msg}</p>

            {cratesAvailable > 0 ? (
              <button
                type="button"
                onClick={handleOpen}
                className="mt-4 rounded-xl bg-gradient-to-r from-primary to-accent px-4 py-2 text-sm font-bold text-white hover:opacity-90"
              >
                Open next crate ({cratesAvailable} left) 🎁
              </button>
            ) : (
              <p className="mt-4 rounded-xl bg-status-completed/20 px-4 py-2 text-sm font-bold text-status-completed">
                🎉 All crates opened!
              </p>
            )}
          </>
        ) : showCrate && cratesAvailable > 0 ? (
          <>
            <p className="animate-bounce text-6xl">📦</p>
            <p className="mt-3 text-sm font-semibold text-espresso">
              {cratesAvailable} crate{cratesAvailable === 1 ? "" : "s"} ready!
            </p>
            <button
              type="button"
              onClick={handleOpen}
              className="mt-4 rounded-xl bg-gradient-to-r from-primary to-accent px-6 py-2.5 text-sm font-bold text-white transition-transform hover:scale-105 hover:opacity-90"
            >
              Open Crate 🎁
            </button>
          </>
        ) : (
          <>
            <p className="text-6xl opacity-30 grayscale">📦</p>
            <p className="mt-3 text-sm text-warmgray">
              {allOpened
                ? "All crates opened for today! 🎉"
                : "Complete a focus session to earn a crate!"}
            </p>
          </>
        )}
      </div>

      {/* Loot history */}
      {history.length > 0 && (
        <div className="mt-4">
          <p className="text-[10px] font-bold uppercase tracking-wide text-warmgray">
            Today's loot
          </p>
          <div className="mt-2 flex items-center gap-2">
            {history.map((icon, index) => (
              <span
                key={`${icon}-${index}`}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-light text-lg"
              >
                {icon}
              </span>
            ))}
          </div>
        </div>
      )}

      <p className="mt-4 text-[10px] leading-relaxed text-warmgray">
        Earn a crate for every focus session you complete. Open it for a random
        fun reward!
      </p>
    </div>
  );
}

export default LootCrateCard;
