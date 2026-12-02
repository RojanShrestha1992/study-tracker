import { useState } from 'react';
import { BookOpen, Layers, Sparkles } from 'lucide-react';
import Modal from '../ui/Modal.jsx';

function formatFocusTime(seconds) {
  const safeSeconds = Math.max(0, Math.floor(Number(seconds) || 0));
  const minutes = Math.floor(safeSeconds / 60);
  const remainingSeconds = safeSeconds % 60;
  return `${minutes} min ${remainingSeconds} sec`;
}

function SessionSummaryModal({ summary, onContinue }) {
  const [markChapterCompleted, setMarkChapterCompleted] = useState(false);

  if (!summary) return null;

  return (
    <Modal isOpen onClose={() => onContinue(false)} title="Session Summary">
      <div className="flex flex-col items-center text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#FFF1D6] text-[#D97706]">
          <Sparkles size={30} aria-hidden="true" />
        </span>
        <h2 className="mt-4 text-2xl font-bold text-[#3B2F2F]">
          Focus Session Completed!
        </h2>
        <p className="mt-1 text-sm text-[#7C6A5D]">
          Great work. Here is what you earned.
        </p>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-[#E7DCCF] bg-[#FFF8F0] p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#7C6A5D]">
            Focus Time
          </p>
          <p className="mt-2 font-['JetBrains_Mono'] text-lg font-bold tabular-nums text-[#3B2F2F]">
            {formatFocusTime(summary.actualElapsedSeconds)}
          </p>
        </div>

        <div className="rounded-2xl border border-[#D97706]/30 bg-[#FEF3C7] p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#B45309]">
            Total XP Earned
          </p>
          <p className="mt-2 font-['JetBrains_Mono'] text-2xl font-bold tabular-nums text-[#D97706]">
            +{summary.xpEarned || 0} XP
          </p>
          <p className="mt-1 font-['JetBrains_Mono'] text-xs tabular-nums text-[#7C6A5D]">
            Base: +{summary.baseXP || 0} XP
          </p>
          {summary.dailyBonus > 0 ? (
            <p className="mt-0.5 font-['JetBrains_Mono'] text-xs tabular-nums text-[#B45309]">
              Daily Bonus: +{summary.dailyBonus} XP
            </p>
          ) : null}
        </div>

        <div className="rounded-2xl border border-[#E7DCCF] bg-[#FFF8F0] p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#7C6A5D]">
            Pauses Taken
          </p>
          <p className="mt-2 font-['JetBrains_Mono'] text-lg font-bold tabular-nums text-[#3B2F2F]">
            {summary.pauseCount || 0} times
          </p>
        </div>

        <div className="rounded-2xl border border-[#E7DCCF] bg-[#FFF8F0] p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#7C6A5D]">
            Subject &amp; Chapter
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF1D6] px-2.5 py-1 text-xs font-semibold text-[#B45309]">
              <BookOpen size={13} aria-hidden="true" />
              {summary.subject?.name || 'No subject'}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2.5 py-1 text-xs font-semibold text-[#15803D]">
              <Layers size={13} aria-hidden="true" />
              {summary.chapter
                ? `Ch. ${summary.chapter.chapterNumber} · ${summary.chapter.title}`
                : 'No chapter'}
            </span>
          </div>
        </div>
      </div>

      {summary.chapter ? (
        <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-2xl border border-[#D97706]/30 bg-[#FFF1D6] p-4 active:scale-[0.99]">
          <input
            type="checkbox"
            checked={markChapterCompleted}
            onChange={(event) => setMarkChapterCompleted(event.target.checked)}
            className="mt-0.5 h-4 w-4 accent-[#D97706]"
          />
          <span className="text-sm leading-6 text-[#3B2F2F]">
            Mark chapter as completed{' '}
            <span className="font-['JetBrains_Mono'] font-semibold tabular-nums text-[#B45309]">
              (+100 XP bonus)
            </span>
          </span>
        </label>
      ) : null}

      <button
        type="button"
        onClick={() => onContinue(markChapterCompleted)}
        className="mt-6 w-full rounded-xl bg-[#D97706] px-4 py-3 font-bold text-white transition-colors hover:bg-[#B45309] active:scale-95"
      >
        Continue Studying
      </button>
    </Modal>
  );
}

export default SessionSummaryModal;
