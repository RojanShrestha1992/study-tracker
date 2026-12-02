import { useCallback, useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Check,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";
import useOnboardingStore from "../../stores/onboardingStore.js";

const ICONS = {
  Flame,
  Clock,
  BookOpen,
  CheckSquare,
  Users,
  Trophy,
};

const TOOLTIP_WIDTH = 384;
const TOOLTIP_HEIGHT = 230;
const SPOTLIGHT_PADDING = 4;
const MEASURE_DEBOUNCE = 80;

function clamp(value, min, max) {
  if (max < min) return min;
  return Math.min(Math.max(value, min), max);
}

function measureTarget(selector) {
  if (!selector || typeof document === "undefined") return null;

  const element = document.querySelector(selector);
  if (!element) return null;

  const bounds = element.getBoundingClientRect();
  if (bounds.width === 0 && bounds.height === 0) return null;

  return {
    top: bounds.top,
    left: bounds.left,
    width: bounds.width,
    height: bounds.height,
    bottom: bounds.bottom,
    right: bounds.right,
  };
}

function getFallbackRect() {
  const width = Math.min(320, window.innerWidth - 64);
  const height = 120;
  const left = (window.innerWidth - width) / 2;
  const top = (window.innerHeight - height) / 2;

  return {
    top,
    left,
    width,
    height,
    bottom: top + height,
    right: left + width,
  };
}

function getPlacementOrder(placement) {
  if (placement === "left") return ["left", "right", "bottom", "top"];
  if (placement === "right") return ["right", "left", "bottom", "top"];
  if (placement === "top") return ["top", "bottom", "right", "left"];
  return ["bottom", "top", "right", "left"];
}

function computeTooltipPosition(rect, placement) {
  const margin = 16;
  const gap = 14;
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  const width = Math.min(TOOLTIP_WIDTH, viewportWidth - margin * 2);
  const height = Math.min(TOOLTIP_HEIGHT, viewportHeight - margin * 2);
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;

  const positions = {
    bottom: { top: rect.bottom + gap, left: centerX - width / 2 },
    top: { top: rect.top - height - gap, left: centerX - width / 2 },
    left: { top: centerY - height / 2, left: rect.left - width - gap },
    right: { top: centerY - height / 2, left: rect.right + gap },
  };

  for (const candidate of getPlacementOrder(placement)) {
    const position = positions[candidate];
    const fits =
      position.top >= margin &&
      position.left >= margin &&
      position.top + height <= viewportHeight - margin &&
      position.left + width <= viewportWidth - margin;

    if (fits) return position;
  }

  return {
    top: clamp(
      rect.bottom + gap,
      margin,
      viewportHeight - height - margin,
    ),
    left: clamp(
      centerX - width / 2,
      margin,
      viewportWidth - width - margin,
    ),
  };
}

function OnboardingSpotlight() {
  const isTourActive = useOnboardingStore((state) => state.isTourActive);
  const steps = useOnboardingStore((state) => state.steps);
  const currentStepIndex = useOnboardingStore(
    (state) => state.currentStepIndex,
  );
  const nextStep = useOnboardingStore((state) => state.nextStep);
  const prevStep = useOnboardingStore((state) => state.prevStep);
  const skipTour = useOnboardingStore((state) => state.skipTour);
  const finishTour = useOnboardingStore((state) => state.finishTour);

  const [rect, setRect] = useState(null);
  const [targetFound, setTargetFound] = useState(true);
  const tooltipRef = useRef(null);

  const step = steps[currentStepIndex] || null;
  const targetSelector = step?.target;

  const measure = useCallback(() => {
    if (!isTourActive) return;

    const measured = measureTarget(targetSelector);
    setRect(measured || getFallbackRect());
    setTargetFound(Boolean(measured));
  }, [isTourActive, targetSelector]);

  const scrollToTarget = useCallback(() => {
    if (!targetSelector) return;
    const element = document.querySelector(targetSelector);
    if (!element) return;
    element.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [targetSelector]);

  useEffect(() => {
    if (!isTourActive || !targetSelector) return undefined;

    let debounceTimer = null;
    const scheduleMeasure = () => {
      window.clearTimeout(debounceTimer);
      debounceTimer = window.setTimeout(measure, MEASURE_DEBOUNCE);
    };
    const frame = window.requestAnimationFrame(() => {
      scrollToTarget();
      scheduleMeasure();
    });

    window.addEventListener("resize", scheduleMeasure);
    window.addEventListener("scroll", scheduleMeasure, true);

    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(debounceTimer);
      window.removeEventListener("resize", scheduleMeasure);
      window.removeEventListener("scroll", scheduleMeasure, true);
    };
  }, [isTourActive, measure, scrollToTarget, targetSelector]);

  useEffect(() => {
    if (!isTourActive) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") void skipTour();
      if (event.key === "ArrowRight") nextStep();
      if (event.key === "ArrowLeft") prevStep();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isTourActive, nextStep, prevStep, skipTour]);

  useEffect(() => {
    if (!isTourActive) return undefined;

    tooltipRef.current?.focus();
    return undefined;
  }, [isTourActive, currentStepIndex]);

  if (!isTourActive || !step) return null;

  const activeRect = rect || getFallbackRect();
  const position = computeTooltipPosition(activeRect, step.placement);
  const StepIcon = ICONS[step.icon] || Sparkles;
  const isLastStep = currentStepIndex === steps.length - 1;
  const padding = SPOTLIGHT_PADDING;
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  const topMaskHeight = Math.max(0, activeRect.top - padding);
  const bottomMaskTop = activeRect.bottom + padding;
  const leftMaskWidth = Math.max(0, activeRect.left - padding);
  const rightMaskLeft = activeRect.right + padding;
  const bandHeight = Math.max(0, activeRect.height + padding * 2);

  return (
    <div
      className="fixed inset-0 z-[60]"
      role="dialog"
      aria-modal="true"
      aria-label="Interactive onboarding tour"
    >
      <div
        className="absolute left-0 right-0 top-0 bg-black/55"
        style={{ height: topMaskHeight }}
      />
      <div
        className="absolute bottom-0 left-0 right-0 bg-black/55"
        style={{ top: bottomMaskTop, height: Math.max(0, viewportHeight - bottomMaskTop) }}
      />
      <div
        className="absolute top-0 bg-black/55"
        style={{ left: 0, width: leftMaskWidth, top: activeRect.top - padding, height: bandHeight }}
      />
      <div
        className="absolute top-0 bg-black/55"
        style={{
          left: rightMaskLeft,
          width: Math.max(0, viewportWidth - rightMaskLeft),
          top: activeRect.top - padding,
          height: bandHeight,
        }}
      />

      <div
        className="pointer-events-none absolute animate-pulse rounded-2xl ring-2 ring-[#D97706] ring-offset-2 ring-offset-[#FFF8F0]"
        style={{
          top: activeRect.top - padding,
          left: activeRect.left - padding,
          width: activeRect.width + padding * 2,
          height: activeRect.height + padding * 2,
        }}
      />

      <div
        ref={tooltipRef}
        tabIndex={-1}
        className="absolute w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-[#E7DCCF] bg-[#FFFCF7] p-5 shadow-2xl outline-none"
        style={{ top: position.top, left: position.left }}
      >
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#D97706]">
            <StepIcon size={17} aria-hidden="true" />
          </span>
          <span className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 font-['JetBrains_Mono'] text-xs font-bold text-[#D97706]">
            Step {currentStepIndex + 1} of {steps.length}
          </span>
        </div>

        <h2 className="mt-3 text-lg font-bold text-[#3B2F2F]">{step.title}</h2>
        <p className="mt-2 text-sm leading-6 text-[#3B2F2F]/80">
          {step.description}
        </p>
        {!targetFound ? (
          <p className="mt-2 text-xs text-[#7C6A5D]">
            This item is not on screen right now.
          </p>
        ) : null}

        <div className="mt-5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => void skipTour()}
            className="rounded-md px-1 py-1 text-xs font-semibold text-[#3B2F2F]/50 transition-colors hover:text-[#3B2F2F] active:scale-95"
          >
            Skip
          </button>

          <div className="flex items-center gap-2">
            {currentStepIndex > 0 ? (
              <button
                type="button"
                onClick={prevStep}
                className="inline-flex items-center gap-1 rounded-xl border border-[#E7DCCF] px-3 py-1.5 text-xs font-bold text-[#3B2F2F] transition-colors hover:bg-[#FFF8F0] active:scale-95"
              >
                <ChevronLeft size={14} aria-hidden="true" />
                Back
              </button>
            ) : null}

            <button
              type="button"
              onClick={isLastStep ? () => void finishTour() : nextStep}
              className="inline-flex items-center gap-1 rounded-xl bg-[#D97706] px-4 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#B45309] active:scale-95"
            >
              {isLastStep ? (
                <Check size={14} aria-hidden="true" />
              ) : (
                <ChevronRight size={14} aria-hidden="true" />
              )}
              {isLastStep ? "Finish" : "Next"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default OnboardingSpotlight;
