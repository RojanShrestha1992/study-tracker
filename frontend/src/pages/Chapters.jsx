import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  Circle,
  MoreVertical,
  Pencil,
  Play,
  Plus,
  Trash2,
} from "lucide-react";
import Modal from "../components/ui/Modal.jsx";
import ConfirmDialog from "../components/ui/ConfirmDialog.jsx";
import { SkeletonGroup } from "../components/ui/SkeletonLoader.jsx";
import api from "../utils/api.js";
import useToastStore from "../stores/toastStore.js";
import useUserStore from "../stores/userStore.js";

function getErrorMessage(error, fallback) {
  return error?.response?.data?.message || error?.message || fallback;
}

function sortChapters(chapters) {
  return [...chapters].sort(
    (first, second) =>
      Number(first.chapterNumber) - Number(second.chapterNumber),
  );
}

function nextChapterNumber(chapters) {
  return (
    chapters.reduce(
      (max, chapter) => Math.max(max, Number(chapter.chapterNumber) || 0),
      0,
    ) + 1
  );
}

function ChapterFormModal({ chapter, defaultNumber, onClose, onSubmit }) {
  const [chapterNumber, setChapterNumber] = useState(
    chapter?.chapterNumber ?? defaultNumber ?? 1,
  );
  const [title, setTitle] = useState(chapter?.title || "");
  const [description, setDescription] = useState(chapter?.description || "");
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!title.trim() || isSaving) return;

    setIsSaving(true);
    try {
      await onSubmit({
        chapterNumber: Number(chapterNumber),
        title: title.trim(),
        description: description.trim(),
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      title={chapter ? "Edit Chapter" : "Add Chapter"}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="chapter-number"
            className="mb-1.5 block text-sm font-medium text-[#3B2F2F]"
          >
            Chapter number
          </label>
          <input
            id="chapter-number"
            type="number"
            min="1"
            step="1"
            required
            value={chapterNumber}
            onChange={(event) => setChapterNumber(event.target.value)}
            className="w-full rounded-xl border border-[#E7DCCF] bg-[#FFF8F0] px-3 py-2 font-['JetBrains_Mono'] tabular-nums text-[#3B2F2F] outline-none focus:border-[#D97706]"
          />
        </div>

        <div>
          <label
            htmlFor="chapter-title"
            className="mb-1.5 block text-sm font-medium text-[#3B2F2F]"
          >
            Title
          </label>
          <input
            id="chapter-title"
            type="text"
            required
            maxLength={150}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            className="w-full rounded-xl border border-[#E7DCCF] bg-[#FFF8F0] px-3 py-2 text-[#3B2F2F] outline-none focus:border-[#D97706]"
            placeholder="e.g. Linear Equations"
          />
        </div>

        <div>
          <label
            htmlFor="chapter-description"
            className="mb-1.5 block text-sm font-medium text-[#3B2F2F]"
          >
            Description{" "}
            <span className="text-xs font-normal text-[#3B2F2F]/50">
              (optional)
            </span>
          </label>
          <textarea
            id="chapter-description"
            rows={3}
            maxLength={500}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            className="w-full resize-none rounded-xl border border-[#E7DCCF] bg-[#FFF8F0] px-3 py-2 text-[#3B2F2F] outline-none focus:border-[#D97706]"
            placeholder="What will this chapter cover?"
          />
        </div>

        <div className="flex flex-col gap-3 sm:flex-row-reverse">
          <button
            type="submit"
            disabled={isSaving || !title.trim()}
            className="inline-flex flex-1 items-center justify-center rounded-xl bg-[#D97706] px-4 py-2.5 text-xs font-bold text-white transition-all hover:bg-[#B45309] active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSaving ? "Saving..." : chapter ? "Save Changes" : "Add Chapter"}
          </button>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="inline-flex flex-1 items-center justify-center rounded-xl border border-[#E7DCCF] bg-[#FFF8F0] px-4 py-2.5 text-xs font-bold text-[#3B2F2F]/70 transition-colors hover:bg-[#E7DCCF]/30 active:scale-95 disabled:opacity-60"
          >
            Cancel
          </button>
        </div>
      </form>
    </Modal>
  );
}

function Chapters() {
  const { subjectId } = useParams();
  const navigate = useNavigate();
  const addToast = useToastStore((state) => state.addToast);
  const fetchUser = useUserStore((state) => state.fetchUser);

  const [subject, setSubject] = useState(null);
  const [chapters, setChapters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [quickTitle, setQuickTitle] = useState("");
  const [isQuickAdding, setIsQuickAdding] = useState(false);
  const [activeMenuId, setActiveMenuId] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingChapter, setEditingChapter] = useState(null);
  const [chapterToDelete, setChapterToDelete] = useState(null);
  const menuContainerRef = useRef(null);

  useEffect(() => {
    let active = true;

    async function loadCurriculum() {
      try {
        setLoading(true);
        const [subjectResponse, chaptersResponse] = await Promise.all([
          api.get(`/api/subjects/${subjectId}`),
          api.get(`/api/chapters/subject/${subjectId}`),
        ]);

        if (!active) return;
        setSubject(subjectResponse.data.subject || null);
        setChapters(sortChapters(chaptersResponse.data.chapters || []));
      } catch (error) {
        if (active) {
          addToast(
            getErrorMessage(error, "Unable to load chapter curriculum"),
            "error",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadCurriculum();

    return () => {
      active = false;
    };
  }, [addToast, subjectId]);

  useEffect(() => {
    if (!activeMenuId) return undefined;

    const handlePointerDown = (event) => {
      if (!menuContainerRef.current?.contains(event.target)) {
        setActiveMenuId(null);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [activeMenuId]);

  const completedCount = useMemo(
    () => chapters.filter((chapter) => chapter.status === "completed").length,
    [chapters],
  );
  const progressPercent =
    chapters.length > 0
      ? Math.round((completedCount / chapters.length) * 100)
      : 0;

  const handleQuickAdd = async (event) => {
    event.preventDefault();
    const title = quickTitle.trim();
    if (!title || isQuickAdding) return;

    setIsQuickAdding(true);
    try {
      const { data } = await api.post("/api/chapters", {
        subjectId,
        chapterNumber: nextChapterNumber(chapters),
        title,
      });

      setChapters((current) => sortChapters([...current, data.chapter]));
      setQuickTitle("");
      addToast("Chapter added", "success");
    } catch (error) {
      addToast(getErrorMessage(error, "Unable to add chapter"), "error");
    } finally {
      setIsQuickAdding(false);
    }
  };

  const handleToggleStatus = async (chapter) => {
    const nextStatus =
      chapter.status === "completed" ? "pending" : "completed";

    try {
      const { data } = await api.patch(`/api/chapters/${chapter._id}/status`, {
        status: nextStatus,
      });

      setChapters((current) =>
        sortChapters(
          current.map((item) =>
            item._id === chapter._id ? data.chapter : item,
          ),
        ),
      );

      if (data.earnedXp > 0) {
        addToast(`+${data.earnedXp} XP! Chapter completed`, "xp");
        void fetchUser();
      } else {
        addToast(
          nextStatus === "completed" ? "Chapter completed" : "Chapter reopened",
          "success",
        );
      }
    } catch (error) {
      addToast(
        getErrorMessage(error, "Unable to update chapter status"),
        "error",
      );
    }
  };

  const handleStudyChapter = (chapter) => {
    if (!subject) return;

    navigate("/timer", {
      state: {
        autoSelect: {
          subject: {
            _id: subject._id,
            name: subject.name,
            color: subject.color,
          },
          chapter: {
            _id: chapter._id,
            title: chapter.title,
            chapterNumber: chapter.chapterNumber,
          },
        },
      },
    });
  };

  const handleSaveChapter = async (formData) => {
    try {
      if (editingChapter) {
        const { data } = await api.put(
          `/api/chapters/${editingChapter._id}`,
          formData,
        );
        setChapters((current) =>
          sortChapters(
            current.map((item) =>
              item._id === editingChapter._id ? data.chapter : item,
            ),
          ),
        );
        addToast("Chapter updated", "success");
      } else {
        const { data } = await api.post("/api/chapters", {
          subjectId,
          ...formData,
        });
        setChapters((current) => sortChapters([...current, data.chapter]));
        addToast("Chapter added", "success");
      }

      setIsFormOpen(false);
      setEditingChapter(null);
    } catch (error) {
      addToast(getErrorMessage(error, "Unable to save chapter"), "error");
    }
  };

  const handleDeleteChapter = async () => {
    if (!chapterToDelete) return;

    try {
      await api.delete(`/api/chapters/${chapterToDelete._id}`);
      setChapters((current) =>
        current.filter((item) => item._id !== chapterToDelete._id),
      );
      setChapterToDelete(null);
      addToast("Chapter deleted", "info");
    } catch (error) {
      addToast(getErrorMessage(error, "Unable to delete chapter"), "error");
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5 font-['Outfit'] text-[#3B2F2F]">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E7DCCF] pb-4 sm:flex-row sm:items-center">
        <div>
          <button
            type="button"
            onClick={() => navigate("/subjects")}
            className="mb-1 inline-flex items-center gap-1.5 text-xs font-semibold text-[#3B2F2F]/60 transition-colors hover:text-[#D97706] active:scale-95"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Back to Subjects</span>
          </button>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-[#3B2F2F] sm:text-3xl">
            <span>{subject?.name || "Subject"}</span>
            <span className="rounded-full border border-[#FDE68A] bg-[#FEF3C7] px-2 py-0.5 font-['JetBrains_Mono'] text-xs font-bold tabular-nums text-[#D97706]">
              {chapters.length} chapters
            </span>
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-4 rounded-2xl border border-[#E7DCCF] bg-[#FFFCF7] px-4 py-2.5 shadow-xs">
            <div>
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#3B2F2F]/50">
                Curriculum Progress
              </span>
              <span className="font-['JetBrains_Mono'] text-sm font-bold tabular-nums text-[#3B2F2F]">
                {completedCount} / {chapters.length} ({progressPercent}%)
              </span>
            </div>
            <div className="h-2 w-24 overflow-hidden rounded-full bg-[#E7DCCF]/50">
              <div
                className="h-full rounded-full bg-[#65A30D] transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingChapter(null);
              setIsFormOpen(true);
            }}
            aria-label="Add chapter with details"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E7DCCF] bg-[#FFFCF7] text-[#D97706] transition-all hover:border-[#D97706]/40 hover:bg-[#FEF3C7] active:scale-95"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#E7DCCF] bg-[#FFFCF7] shadow-xs">
        {loading ? (
          <div className="space-y-2 p-4">
            <SkeletonGroup count={4} variant="list-item" />
          </div>
        ) : chapters.length === 0 ? (
          <div className="p-8 text-center">
            <BookOpen className="mx-auto h-10 w-10 text-[#D97706]" />
            <p className="mt-3 text-sm font-semibold text-[#3B2F2F]">
              No chapters added yet.
            </p>
            <p className="mt-1 text-xs text-[#3B2F2F]/50">
              Use the quick input below to add your first chapter.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E7DCCF]/60">
            {chapters.map((chapter) => {
              const isCompleted = chapter.status === "completed";
              const isOngoing = chapter.status === "ongoing";

              return (
                <div
                  key={chapter._id}
                  className="group flex items-center justify-between gap-3 p-3.5 transition-colors hover:bg-[#FFF8F0]/50 sm:p-4"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(chapter)}
                      title={
                        isCompleted
                          ? "Mark Pending"
                          : "Mark Completed (+100 XP)"
                      }
                      aria-label={
                        isCompleted
                          ? `Mark chapter ${chapter.chapterNumber} pending`
                          : `Mark chapter ${chapter.chapterNumber} completed`
                      }
                      className="shrink-0 transition-colors active:scale-95"
                    >
                      {isCompleted ? (
                        <CheckCircle2 className="h-5 w-5 fill-[#DCFCE7] text-[#65A30D]" />
                      ) : (
                        <Circle className="h-5 w-5 text-[#3B2F2F]/30 hover:text-[#65A30D]" />
                      )}
                    </button>

                    <span className="shrink-0 rounded-lg border border-[#E7DCCF] bg-[#FFF8F0] px-2 py-0.5 font-['JetBrains_Mono'] text-xs font-bold tabular-nums text-[#3B2F2F]/70">
                      Ch. {chapter.chapterNumber}
                    </span>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p
                          className={`truncate text-sm font-semibold ${
                            isCompleted
                              ? "text-[#3B2F2F]/40 line-through"
                              : "text-[#3B2F2F]"
                          }`}
                        >
                          {chapter.title}
                        </p>
                        {isOngoing ? (
                          <span className="shrink-0 rounded-full border border-[#FDE68A] bg-[#FEF3C7] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#D97706]">
                            Ongoing
                          </span>
                        ) : null}
                      </div>
                      {chapter.description ? (
                        <p className="mt-0.5 max-w-md truncate text-xs text-[#3B2F2F]/50">
                          {chapter.description}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {!isCompleted ? (
                      <button
                        type="button"
                        onClick={() => handleStudyChapter(chapter)}
                        className="flex items-center gap-1.5 rounded-xl border border-[#E7DCCF] bg-[#FFF8F0] px-3 py-1.5 text-xs font-bold text-[#D97706] shadow-2xs transition-all hover:border-[#FDE68A] hover:bg-[#FEF3C7] active:scale-95"
                      >
                        <Play className="h-3.5 w-3.5 fill-[#D97706]" />
                        <span>Study Now</span>
                      </button>
                    ) : null}

                    <div
                      ref={activeMenuId === chapter._id ? menuContainerRef : null}
                      className="relative"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setActiveMenuId(
                            activeMenuId === chapter._id ? null : chapter._id,
                          )
                        }
                        aria-label={`Options for chapter ${chapter.chapterNumber}`}
                        aria-haspopup="menu"
                        aria-expanded={activeMenuId === chapter._id}
                        className="rounded-lg p-1.5 text-[#3B2F2F]/30 transition-colors hover:bg-[#FFF8F0] hover:text-[#3B2F2F] active:scale-95"
                      >
                        <MoreVertical className="h-4 w-4" />
                      </button>

                      {activeMenuId === chapter._id ? (
                        <div
                          role="menu"
                          className="absolute right-0 top-full z-20 mt-1 w-28 rounded-xl border border-[#E7DCCF] bg-[#FFFCF7] p-1 shadow-lg"
                        >
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setActiveMenuId(null);
                              setEditingChapter(chapter);
                              setIsFormOpen(true);
                            }}
                            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1 text-xs text-[#3B2F2F] transition-colors hover:bg-[#FFF8F0] active:scale-95"
                          >
                            <Pencil className="h-3 w-3" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setActiveMenuId(null);
                              setChapterToDelete(chapter);
                            }}
                            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1 text-xs text-[#EF4444] transition-colors hover:bg-[#FEE2E2] active:scale-95"
                          >
                            <Trash2 className="h-3 w-3" />
                            <span>Delete</span>
                          </button>
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <form
          onSubmit={handleQuickAdd}
          className="flex items-center gap-2 border-t border-[#E7DCCF] bg-[#FFF8F0]/40 p-3"
        >
          <Plus className="ml-1 h-4 w-4 shrink-0 text-[#D97706]" />
          <input
            type="text"
            value={quickTitle}
            onChange={(event) => setQuickTitle(event.target.value)}
            maxLength={150}
            placeholder="Add next chapter (type title and press Enter)..."
            className="flex-1 border-none bg-transparent text-xs text-[#3B2F2F] placeholder-[#3B2F2F]/40 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!quickTitle.trim() || isQuickAdding}
            className="rounded-lg bg-[#D97706] px-3 py-1 text-xs font-bold text-white transition-all hover:bg-[#B45309] active:scale-95 disabled:opacity-40"
          >
            {isQuickAdding ? "Adding..." : "Add"}
          </button>
        </form>
      </div>

      {isFormOpen ? (
        <ChapterFormModal
          key={editingChapter?._id || "new"}
          chapter={editingChapter}
          defaultNumber={nextChapterNumber(chapters)}
          onClose={() => {
            setIsFormOpen(false);
            setEditingChapter(null);
          }}
          onSubmit={handleSaveChapter}
        />
      ) : null}

      <ConfirmDialog
        isOpen={Boolean(chapterToDelete)}
        onClose={() => setChapterToDelete(null)}
        title="Delete Chapter"
        message={`Delete ${chapterToDelete?.title || "this chapter"}? This cannot be undone.`}
        confirmText="Delete"
        confirmVariant="danger"
        onConfirm={handleDeleteChapter}
      />
    </div>
  );
}

export default Chapters;
