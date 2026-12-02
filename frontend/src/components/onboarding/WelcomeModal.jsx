import { useEffect, useId } from "react";
import { Sparkles, X } from "lucide-react";
import useOnboardingStore from "../../stores/onboardingStore.js";

function WelcomeModal() {
  const isOpen = useOnboardingStore((state) => state.isOpen);
  const startTour = useOnboardingStore((state) => state.startTour);
  const skipTour = useOnboardingStore((state) => state.skipTour);
  const titleId = useId();

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") void skipTour();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, skipTour]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 px-4"
      onClick={() => void skipTour()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-[480px] rounded-2xl border border-[#E7DCCF] bg-[#FFFCF7] p-7 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FEF3C7] text-[#D97706]">
            <Sparkles size={24} aria-hidden="true" />
          </span>
          <button
            type="button"
            onClick={() => void skipTour()}
            aria-label="Close welcome message"
            className="rounded-lg p-1.5 text-[#3B2F2F]/50 transition-colors hover:bg-[#FFF1D6] hover:text-[#3B2F2F] active:scale-95"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <h2
          id={titleId}
          className="mt-5 text-2xl font-bold tracking-tight text-[#3B2F2F]"
        >
          Welcome to StudyMitra!
        </h2>
        <p className="mt-3 text-sm leading-6 text-[#3B2F2F]/80">
          StudyMitra turns your study routine into a game. Log focus sessions to
          earn XP, keep your streak alive, unlock badges, and climb the
          leaderboard while you work through your subjects.
        </p>
        <p className="mt-2 text-sm leading-6 text-[#3B2F2F]/60">
          Take a short tour to see where everything lives.
        </p>

        <div className="mt-7 flex flex-col items-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={startTour}
            className="w-full rounded-xl bg-[#D97706] px-5 py-2.5 font-bold text-white transition-colors hover:bg-[#B45309] active:scale-95 sm:w-auto"
          >
            Take Quick Tour
          </button>
          <button
            type="button"
            onClick={() => void skipTour()}
            className="px-2 py-2 text-sm font-semibold text-[#3B2F2F]/60 transition-colors hover:text-[#3B2F2F] active:scale-95"
          >
            Skip For Now
          </button>
        </div>
      </div>
    </div>
  );
}

export default WelcomeModal;
