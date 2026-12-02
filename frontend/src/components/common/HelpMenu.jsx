import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { HelpCircle } from "lucide-react";
import useOnboardingStore from "../../stores/onboardingStore.js";

function HelpMenu({ compact = false, onAction }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const navigate = useNavigate();
  const restartTour = useOnboardingStore((state) => state.restartTour);

  useEffect(() => {
    if (!open) return undefined;

    const handleOutsideClick = (event) => {
      if (!containerRef.current?.contains(event.target)) setOpen(false);
    };

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [open]);

  const handleRestart = () => {
    navigate("/dashboard");
    restartTour();
    setOpen(false);
    onAction?.();
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-haspopup="menu"
        aria-expanded={open}
        title="Help and tour"
        className={
          compact
            ? "flex h-8 w-8 items-center justify-center rounded-lg text-warmgray transition-colors hover:bg-primary-light hover:text-primary active:scale-95"
            : "inline-flex items-center gap-2 rounded-xl border border-[#E7DCCF] bg-[#FFFCF7] px-4 py-2 text-sm font-bold text-[#3B2F2F] transition-colors hover:bg-[#FFF8F0] active:scale-95"
        }
      >
        <HelpCircle size={compact ? 17 : 18} aria-hidden="true" />
        {compact ? null : <span>Help &amp; Tour</span>}
      </button>

      {open ? (
        <div
          role="menu"
          className={`absolute z-40 w-56 rounded-xl border border-[#E7DCCF] bg-[#FFFCF7] p-1.5 shadow-2xl ${
            compact ? "bottom-full right-0 mb-2" : "left-0 top-full mt-2"
          }`}
        >
          <button
            type="button"
            role="menuitem"
            onClick={handleRestart}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold text-[#3B2F2F] transition-colors hover:bg-[#FFF1D6] active:scale-95"
          >
            <HelpCircle size={16} className="text-[#D97706]" aria-hidden="true" />
            Restart Interactive Tour
          </button>
        </div>
      ) : null}
    </div>
  );
}

export default HelpMenu;
