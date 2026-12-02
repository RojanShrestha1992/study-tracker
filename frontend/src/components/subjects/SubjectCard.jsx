import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BookOpen,
  Clock,
  MoreVertical,
  Pencil,
  Trash2,
} from "lucide-react";
import { formatDuration } from "../../utils/formatDate.js";

function SubjectCard({ subject, onEdit, onDelete }) {
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!isMenuOpen) return undefined;

    const handlePointerDown = (event) => {
      if (!menuRef.current?.contains(event.target)) {
        setIsMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [isMenuOpen]);

  const openChapters = () => {
    navigate(`/subjects/${subject._id}/chapters`, {
      state: { subjectName: subject.name },
    });
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={openChapters}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          openChapters();
        }
      }}
      className="group relative flex cursor-pointer flex-col justify-between rounded-2xl border border-[#E7DCCF] bg-[#FFFCF7] p-5 shadow-xs transition-all duration-200 hover:border-[#D97706]/50 hover:shadow-md"
    >
      <div>
        <div className="flex items-start justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
              style={{ backgroundColor: subject.color || "#D97706" }}
            >
              <BookOpen className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h3 className="max-w-[180px] truncate text-base font-bold text-[#3B2F2F] transition-colors group-hover:text-[#D97706]">
                {subject.name}
              </h3>
              <span className="mt-0.5 flex items-center gap-1 font-['JetBrains_Mono'] text-[11px] tabular-nums text-[#3B2F2F]/50">
                <Clock className="h-3 w-3" />
                {formatDuration(subject.totalFocusMinutes || 0)} focus total
              </span>
            </div>
          </div>

          <div
            ref={menuRef}
            className="relative"
            onClick={(event) => event.stopPropagation()}
            onKeyDown={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              aria-label={`Options for ${subject.name}`}
              aria-haspopup="menu"
              aria-expanded={isMenuOpen}
              onClick={() => setIsMenuOpen((open) => !open)}
              className="rounded-lg p-1.5 text-[#3B2F2F]/40 transition-colors hover:bg-[#FFF8F0] hover:text-[#3B2F2F] active:scale-95"
            >
              <MoreVertical className="h-4 w-4" />
            </button>

            {isMenuOpen ? (
              <div
                role="menu"
                className="absolute right-0 top-full z-20 mt-1 w-32 rounded-xl border border-[#E7DCCF] bg-[#FFFCF7] p-1 shadow-lg"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setIsMenuOpen(false);
                    onEdit?.(subject);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-xs text-[#3B2F2F] transition-colors hover:bg-[#FFF8F0] active:scale-95"
                >
                  <Pencil className="h-3.5 w-3.5 text-[#3B2F2F]/60" />
                  <span>Edit Subject</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setIsMenuOpen(false);
                    onDelete?.(subject);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-xs text-[#EF4444] transition-colors hover:bg-[#FEE2E2] active:scale-95"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete Subject</span>
                </button>
              </div>
            ) : null}
          </div>
        </div>

        <div className="mt-6">
          <div className="mb-1.5 flex items-center justify-between font-['JetBrains_Mono'] text-xs font-bold tabular-nums text-[#3B2F2F]/70">
            <span>
              {subject.completedChapters || 0} of {subject.totalChapters || 0}{" "}
              Chapters
            </span>
            <span className="text-[#D97706]">
              {subject.progressPercent || 0}%
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#E7DCCF]/50">
            <div
              className="h-full rounded-full bg-[#65A30D] transition-all duration-500"
              style={{ width: `${subject.progressPercent || 0}%` }}
            />
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-[#E7DCCF]/40 pt-3 text-xs font-medium text-[#3B2F2F]/60 transition-colors group-hover:text-[#D97706]">
        <span>View chapters</span>
        <span aria-hidden="true">→</span>
      </div>
    </div>
  );
}

export default SubjectCard;
