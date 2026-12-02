import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleDot,
  Clock,
  Layers,
  Plus,
  Trash2,
} from "lucide-react";
import Button from "../components/ui/Button.jsx";
import Modal from "../components/ui/Modal.jsx";
import ConfirmDialog from "../components/ui/ConfirmDialog.jsx";
import { SkeletonGroup } from "../components/ui/SkeletonLoader.jsx";
import useSyllabusStore from "../stores/syllabusStore.js";
import useToastStore from "../stores/toastStore.js";

const STATUS_OPTIONS = [
  { value: "not_started", label: "Not Started" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
];

const STATUS_STYLES = {
  not_started: "bg-[#F3F4F6] text-[#6B7280] border-[#E5E7EB]",
  in_progress: "bg-[#FEF3C7] text-[#D97706] border-[#FDE68A]",
  completed: "bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]",
};

function toDateInputValue(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
}

function getErrorMessage(error, fallback) {
  return error?.response?.data?.message || error?.message || fallback;
}

function formatHours(value) {
  const number = Number(value) || 0;
  return Number.isInteger(number) ? String(number) : number.toFixed(2);
}

function SyllabusPage() {
  const { subjectId } = useParams();
  const navigate = useNavigate();
  const addToast = useToastStore((state) => state.addToast);

  const activeSubject = useSyllabusStore((state) => state.activeSubject);
  const units = useSyllabusStore((state) => state.units);
  const metrics = useSyllabusStore((state) => state.metrics);
  const isLoading = useSyllabusStore((state) => state.isLoading);
  const error = useSyllabusStore((state) => state.error);
  const fetchSyllabus = useSyllabusStore((state) => state.fetchSyllabus);
  const createUnit = useSyllabusStore((state) => state.createUnit);
  const createChapter = useSyllabusStore((state) => state.createChapter);
  const updateChapterStatus = useSyllabusStore(
    (state) => state.updateChapterStatus,
  );
  const updateExamDate = useSyllabusStore((state) => state.updateExamDate);
  const deleteUnit = useSyllabusStore((state) => state.deleteUnit);
  const deleteChapter = useSyllabusStore((state) => state.deleteChapter);
  const clearError = useSyllabusStore((state) => state.clearError);

  const [expandedUnits, setExpandedUnits] = useState(() => new Set());
  const [unitModalOpen, setUnitModalOpen] = useState(false);
  const [chapterModalOpen, setChapterModalOpen] = useState(false);
  const [examModalOpen, setExamModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  const [unitForm, setUnitForm] = useState({
    unitNumber: 1,
    title: "",
    description: "",
  });
  const [chapterForm, setChapterForm] = useState({
    unitId: "",
    chapterNumber: 1,
    title: "",
    estimatedHours: 1,
    description: "",
  });
  const [examDate, setExamDate] = useState("");

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const data = await fetchSyllabus(subjectId);
        if (active) {
          setExpandedUnits(
            new Set((data.units || []).map((unit) => unit._id)),
          );
        }
      } catch (loadError) {
        if (active) {
          addToast(getErrorMessage(loadError, "Unable to load syllabus"), "error");
        }
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, [addToast, fetchSyllabus, subjectId]);

  useEffect(() => {
    if (error) {
      addToast(error, "error");
      clearError();
    }
  }, [addToast, clearError, error]);

  const toggleUnit = (unitId) => {
    setExpandedUnits((current) => {
      const next = new Set(current);
      if (next.has(unitId)) next.delete(unitId);
      else next.add(unitId);
      return next;
    });
  };

  const openUnitModal = () => {
    setUnitForm({
      unitNumber: units.length + 1,
      title: "",
      description: "",
    });
    setUnitModalOpen(true);
  };

  const openChapterModal = (unitId = "") => {
    if (units.length === 0) {
      addToast("Add a unit before creating chapters", "error");
      return;
    }

    const targetUnitId = unitId || units[0]._id;
    const targetUnit = units.find((unit) => unit._id === targetUnitId) || units[0];
    setChapterForm({
      unitId: targetUnit._id,
      chapterNumber: (targetUnit.chapters?.length || 0) + 1,
      title: "",
      estimatedHours: 1,
      description: "",
    });
    setChapterModalOpen(true);
  };

  const openExamModal = () => {
    setExamDate(toDateInputValue(activeSubject?.examDate));
    setExamModalOpen(true);
  };

  const handleCreateUnit = async (event) => {
    event.preventDefault();
    if (!unitForm.title.trim() || saving) return;

    setSaving(true);
    try {
      await createUnit({ ...unitForm, subjectId });
      addToast("Unit added", "success");
      setUnitModalOpen(false);
    } catch (createError) {
      addToast(getErrorMessage(createError, "Unable to add unit"), "error");
    } finally {
      setSaving(false);
    }
  };

  const handleCreateChapter = async (event) => {
    event.preventDefault();
    if (!chapterForm.title.trim() || saving) return;

    setSaving(true);
    try {
      await createChapter({ ...chapterForm, subjectId });
      addToast("Chapter added", "success");
      setChapterModalOpen(false);
      setExpandedUnits((current) => new Set(current).add(chapterForm.unitId));
    } catch (createError) {
      addToast(getErrorMessage(createError, "Unable to add chapter"), "error");
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (chapterId, status) => {
    try {
      await updateChapterStatus(chapterId, status);
    } catch (statusError) {
      addToast(getErrorMessage(statusError, "Unable to update status"), "error");
    }
  };

  const handleSaveExamDate = async (event) => {
    event.preventDefault();
    setSaving(true);

    try {
      const nextDate = examDate ? new Date(`${examDate}T00:00:00`).toISOString() : null;
      await updateExamDate(subjectId, nextDate);
      addToast(nextDate ? "Exam date saved" : "Exam date cleared", "success");
      setExamModalOpen(false);
    } catch (saveError) {
      addToast(getErrorMessage(saveError, "Unable to save exam date"), "error");
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;

    setSaving(true);
    try {
      if (deleteTarget.type === "unit") {
        await deleteUnit(deleteTarget.unitId);
        addToast("Unit deleted", "success");
      } else {
        await deleteChapter(deleteTarget.unitId, deleteTarget.chapterId);
        addToast("Chapter deleted", "success");
      }
      setDeleteTarget(null);
    } catch (deleteError) {
      addToast(getErrorMessage(deleteError, "Unable to delete"), "error");
    } finally {
      setSaving(false);
    }
  };

  const isInitialLoading = isLoading || !activeSubject;

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => navigate("/subjects")}
        className="inline-flex items-center gap-1.5 rounded-xl px-2 py-1 text-sm font-semibold text-[#7C6A5D] transition-colors hover:text-[#B45309] active:scale-95"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Back to subjects
      </button>

      {isInitialLoading ? (
        <>
          <SkeletonGroup count={1} variant="card" className="h-64 rounded-2xl" />
          <SkeletonGroup count={2} variant="card" className="h-48 rounded-2xl" />
        </>
      ) : (
        <>
          <section className="rounded-2xl border border-[#E7DCCF] bg-[#FFFCF7] p-6 shadow-xl">
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div>
                <h1 className="text-3xl font-bold text-[#3B2F2F]">
                  {activeSubject.name}
                </h1>
                <p className="mt-1 text-sm text-[#7C6A5D]">
                  {activeSubject.code || "No course code"} · Academic syllabus
                </p>
              </div>

              {metrics.examDaysRemaining !== null ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-2 rounded-full border border-[#FDE68A] bg-[#FEF3C7] px-3 py-1.5 font-['JetBrains_Mono'] text-xs font-bold text-[#D97706]">
                    <Calendar size={15} aria-hidden="true" />
                    <AlertCircle size={15} aria-hidden="true" />
                    Exam in {metrics.examDaysRemaining} Days
                  </span>
                  <button
                    type="button"
                    onClick={openExamModal}
                    className="rounded-lg px-2 py-1 text-xs font-semibold text-[#7C6A5D] transition-colors hover:text-[#B45309] active:scale-95"
                  >
                    Change
                  </button>
                </div>
              ) : (
                <Button variant="secondary" size="sm" onClick={openExamModal}>
                  <Calendar size={15} aria-hidden="true" />
                  Set Exam Date
                </Button>
              )}
            </div>

            <div className="mt-8">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold text-[#3B2F2F]">
                  Syllabus Completion:{" "}
                  <span className="font-['JetBrains_Mono'] text-2xl font-bold tabular-nums text-[#3B2F2F]">
                    {metrics.completionPercentage}%
                  </span>
                </p>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D]">
                  <CheckCircle2 size={15} aria-hidden="true" />
                  {metrics.completedChapters}/{metrics.totalChapters} chapters
                </span>
              </div>
              <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-[#E7DCCF]/50">
                <div
                  className="h-full rounded-full bg-[#65A30D] transition-all duration-500"
                  style={{ width: `${metrics.completionPercentage}%` }}
                />
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-[#E7DCCF] bg-[#FFF8F0] p-4">
                <div className="flex items-center gap-2 text-[#7C6A5D]">
                  <BookOpen size={16} aria-hidden="true" />
                  <span className="text-xs font-semibold uppercase tracking-wide">
                    Total Chapters
                  </span>
                </div>
                <p className="mt-2 font-['JetBrains_Mono'] text-xl font-bold tabular-nums text-[#3B2F2F]">
                  {metrics.completedChapters} / {metrics.totalChapters}
                </p>
              </div>

              <div className="rounded-xl border border-[#E7DCCF] bg-[#FFF8F0] p-4">
                <div className="flex items-center gap-2 text-[#7C6A5D]">
                  <Clock size={16} aria-hidden="true" />
                  <span className="text-xs font-semibold uppercase tracking-wide">
                    Remaining Workload
                  </span>
                </div>
                <p className="mt-2 font-['JetBrains_Mono'] text-xl font-bold tabular-nums text-[#B45309]">
                  {formatHours(metrics.remainingHours)} Hours Remaining
                </p>
              </div>

              <div className="rounded-xl border border-[#E7DCCF] bg-[#FFF8F0] p-4">
                <div className="flex items-center gap-2 text-[#7C6A5D]">
                  <Layers size={16} aria-hidden="true" />
                  <span className="text-xs font-semibold uppercase tracking-wide">
                    Total Estimated
                  </span>
                </div>
                <p className="mt-2 font-['JetBrains_Mono'] text-xl font-bold tabular-nums text-[#3B2F2F]">
                  {formatHours(metrics.totalHours)} Total Hours
                </p>
              </div>

              <div className="rounded-xl border border-[#E7DCCF] bg-[#FFF8F0] p-4">
                <div className="flex items-center gap-2 text-[#7C6A5D]">
                  <CircleDot size={16} aria-hidden="true" />
                  <span className="text-xs font-semibold uppercase tracking-wide">
                    Status Distribution
                  </span>
                </div>
                <p className="mt-2 font-['JetBrains_Mono'] text-sm font-bold tabular-nums text-[#3B2F2F]">
                  {metrics.inProgressChapters} In Progress · {metrics.notStartedChapters} Not Started
                </p>
              </div>
            </div>
          </section>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-[#3B2F2F]">Units &amp; Chapters</h2>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" onClick={openExamModal}>
                <Calendar size={15} aria-hidden="true" />
                Exam Date
              </Button>
              <Button size="sm" onClick={openUnitModal}>
                <Plus size={15} aria-hidden="true" />
                Add Unit
              </Button>
            </div>
          </div>

          {units.length === 0 ? (
            <div className="rounded-2xl border border-[#E7DCCF] bg-[#FFFCF7] p-10 text-center shadow-warm">
              <Layers size={44} className="mx-auto text-[#D97706]" aria-hidden="true" />
              <h3 className="mt-4 text-lg font-bold text-[#3B2F2F]">
                No units yet
              </h3>
              <p className="mt-1 text-sm text-[#7C6A5D]">
                Add your first unit, then break it into chapters.
              </p>
              <div className="mt-5 flex justify-center">
                <Button size="sm" onClick={openUnitModal}>
                  <Plus size={15} aria-hidden="true" />
                  Add Unit
                </Button>
              </div>
            </div>
          ) : (
            units.map((unit) => {
              const expanded = expandedUnits.has(unit._id);
              return (
                <section
                  key={unit._id}
                  className="mb-4 overflow-hidden rounded-2xl border border-[#E7DCCF] bg-[#FFFCF7] shadow-warm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                    <button
                      type="button"
                      onClick={() => toggleUnit(unit._id)}
                      className="flex min-w-0 flex-1 items-center gap-3 rounded-xl text-left active:scale-95"
                      aria-expanded={expanded}
                    >
                      {expanded ? (
                        <ChevronDown size={18} className="text-[#7C6A5D]" aria-hidden="true" />
                      ) : (
                        <ChevronRight size={18} className="text-[#7C6A5D]" aria-hidden="true" />
                      )}
                      <span className="rounded-lg border border-[#E7DCCF] bg-[#FFF8F0] px-2 py-1 font-['JetBrains_Mono'] text-xs font-bold text-[#B45309]">
                        Unit {unit.unitNumber}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate font-bold text-[#3B2F2F]">
                          {unit.title}
                        </span>
                        {unit.description ? (
                          <span className="block truncate text-xs text-[#7C6A5D]">
                            {unit.description}
                          </span>
                        ) : null}
                      </span>
                    </button>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg border border-[#E7DCCF] bg-[#FFF8F0] px-2.5 py-1 font-['JetBrains_Mono'] text-xs font-bold tabular-nums text-[#3B2F2F]">
                        {unit.unitCompletedChapters}/{unit.unitTotalChapters} Completed ·{" "}
                        {unit.unitProgressPercentage}%
                      </span>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => openChapterModal(unit._id)}
                      >
                        <Plus size={14} aria-hidden="true" />
                        Add Chapter
                      </Button>
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteTarget({
                            type: "unit",
                            unitId: unit._id,
                            label: unit.title,
                          })
                        }
                        title="Delete unit"
                        className="rounded-lg border border-[#EF4444]/30 p-2 text-[#EF4444] transition-colors hover:bg-red-50 active:scale-95"
                      >
                        <Trash2 size={15} aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {expanded ? (
                    <div className="border-t border-[#E7DCCF] bg-[#FFF8F0]/60 p-4">
                      {unit.chapters?.length ? (
                        <div className="space-y-3">
                          {unit.chapters.map((chapter) => (
                            <div
                              key={chapter._id}
                              className="flex flex-col gap-3 rounded-xl border border-[#E7DCCF] bg-[#FFFCF7] p-4 md:flex-row md:items-center md:justify-between"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="rounded bg-[#FFF8F0] px-2 py-0.5 font-['JetBrains_Mono'] text-xs font-bold tabular-nums text-[#3B2F2F]">
                                    Ch. {chapter.chapterNumber}
                                  </span>
                                  <p className="font-semibold text-[#3B2F2F]">
                                    {chapter.title}
                                  </p>
                                </div>
                                {chapter.description ? (
                                  <p className="mt-1 line-clamp-2 text-xs text-[#7C6A5D]">
                                    {chapter.description}
                                  </p>
                                ) : null}
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center gap-1 rounded-lg border border-[#E7DCCF] px-2 py-1 font-['JetBrains_Mono'] text-xs tabular-nums text-[#3B2F2F]/70">
                                  <Clock size={13} aria-hidden="true" />
                                  {formatHours(chapter.estimatedHours)} hrs
                                </span>
                                <select
                                  value={chapter.status}
                                  onChange={(event) =>
                                    handleStatusChange(chapter._id, event.target.value)
                                  }
                                  className={`rounded-lg border px-2 py-1 text-xs font-semibold outline-none ${STATUS_STYLES[chapter.status] || STATUS_STYLES.not_started}`}
                                  aria-label={`Status for ${chapter.title}`}
                                >
                                  {STATUS_OPTIONS.map((option) => (
                                    <option key={option.value} value={option.value}>
                                      {option.label}
                                    </option>
                                  ))}
                                </select>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDeleteTarget({
                                      type: "chapter",
                                      unitId: unit._id,
                                      chapterId: chapter._id,
                                      label: chapter.title,
                                    })
                                  }
                                  title="Delete chapter"
                                  className="rounded-lg p-2 text-[#7C6A5D] transition-colors hover:bg-red-50 hover:text-[#EF4444] active:scale-95"
                                >
                                  <Trash2 size={15} aria-hidden="true" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="py-4 text-center text-sm text-[#7C6A5D]">
                          No chapters in this unit yet.
                        </p>
                      )}
                    </div>
                  ) : null}
                </section>
              );
            })
          )}
        </>
      )}

      <Modal
        isOpen={unitModalOpen}
        onClose={() => setUnitModalOpen(false)}
        title="Add Unit"
      >
        <form onSubmit={handleCreateUnit} className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-[#3B2F2F]">
              Unit Number
            </span>
            <input
              type="number"
              min="1"
              value={unitForm.unitNumber}
              onChange={(event) =>
                setUnitForm((current) => ({
                  ...current,
                  unitNumber: event.target.value,
                }))
              }
              className="w-full rounded-xl border border-[#E7DCCF] bg-[#FFF8F0] px-3 py-2 outline-none focus:border-[#D97706]"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-[#3B2F2F]">
              Unit Title
            </span>
            <input
              value={unitForm.title}
              onChange={(event) =>
                setUnitForm((current) => ({ ...current, title: event.target.value }))
              }
              className="w-full rounded-xl border border-[#E7DCCF] bg-[#FFF8F0] px-3 py-2 outline-none focus:border-[#D97706]"
              placeholder="Motion in One Dimension"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-[#3B2F2F]">
              Description
            </span>
            <textarea
              rows="3"
              value={unitForm.description}
              onChange={(event) =>
                setUnitForm((current) => ({
                  ...current,
                  description: event.target.value,
                }))
              }
              className="w-full resize-none rounded-xl border border-[#E7DCCF] bg-[#FFF8F0] px-3 py-2 outline-none focus:border-[#D97706]"
            />
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setUnitModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!unitForm.title.trim() || saving}>
              {saving ? "Saving..." : "Add Unit"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={chapterModalOpen}
        onClose={() => setChapterModalOpen(false)}
        title="Add Chapter"
      >
        <form onSubmit={handleCreateChapter} className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-[#3B2F2F]">
              Unit
            </span>
            <select
              value={chapterForm.unitId}
              onChange={(event) =>
                setChapterForm((current) => ({
                  ...current,
                  unitId: event.target.value,
                }))
              }
              className="w-full rounded-xl border border-[#E7DCCF] bg-[#FFF8F0] px-3 py-2 outline-none focus:border-[#D97706]"
            >
              {units.map((unit) => (
                <option key={unit._id} value={unit._id}>
                  Unit {unit.unitNumber} · {unit.title}
                </option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-[#3B2F2F]">
                Chapter Number
              </span>
              <input
                type="number"
                min="1"
                value={chapterForm.chapterNumber}
                onChange={(event) =>
                  setChapterForm((current) => ({
                    ...current,
                    chapterNumber: event.target.value,
                  }))
                }
                className="w-full rounded-xl border border-[#E7DCCF] bg-[#FFF8F0] px-3 py-2 outline-none focus:border-[#D97706]"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-[#3B2F2F]">
                Estimated Hours
              </span>
              <input
                type="number"
                min="0.25"
                step="0.5"
                value={chapterForm.estimatedHours}
                onChange={(event) =>
                  setChapterForm((current) => ({
                    ...current,
                    estimatedHours: event.target.value,
                  }))
                }
                className="w-full rounded-xl border border-[#E7DCCF] bg-[#FFF8F0] px-3 py-2 outline-none focus:border-[#D97706]"
              />
            </label>
          </div>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-[#3B2F2F]">
              Chapter Title
            </span>
            <input
              value={chapterForm.title}
              onChange={(event) =>
                setChapterForm((current) => ({
                  ...current,
                  title: event.target.value,
                }))
              }
              className="w-full rounded-xl border border-[#E7DCCF] bg-[#FFF8F0] px-3 py-2 outline-none focus:border-[#D97706]"
              placeholder="Vectors and Scalars"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-[#3B2F2F]">
              Description
            </span>
            <textarea
              rows="3"
              value={chapterForm.description}
              onChange={(event) =>
                setChapterForm((current) => ({
                  ...current,
                  description: event.target.value,
                }))
              }
              className="w-full resize-none rounded-xl border border-[#E7DCCF] bg-[#FFF8F0] px-3 py-2 outline-none focus:border-[#D97706]"
            />
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setChapterModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!chapterForm.title.trim() || saving}>
              {saving ? "Saving..." : "Add Chapter"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={examModalOpen}
        onClose={() => setExamModalOpen(false)}
        title="Set Exam Date"
      >
        <form onSubmit={handleSaveExamDate} className="space-y-5">
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-[#3B2F2F]">
              Exam Date
            </span>
            <input
              type="date"
              min={new Date().toISOString().slice(0, 10)}
              value={examDate}
              onChange={(event) => setExamDate(event.target.value)}
              className="w-full rounded-xl border border-[#E7DCCF] bg-[#FFF8F0] px-3 py-2 outline-none focus:border-[#D97706]"
            />
          </label>
          <div className="flex flex-wrap justify-end gap-2">
            {activeSubject?.examDate ? (
              <Button
                variant="ghost"
                onClick={() => {
                  setExamDate("");
                  setSaving(true);
                  void updateExamDate(subjectId, null)
                    .then(() => {
                      addToast("Exam date cleared", "success");
                      setExamModalOpen(false);
                    })
                    .catch((clearError) =>
                      addToast(getErrorMessage(clearError, "Unable to clear exam date"), "error"),
                    )
                    .finally(() => setSaving(false));
                }}
                disabled={saving}
              >
                Clear Date
              </Button>
            ) : null}
            <Button variant="ghost" onClick={() => setExamModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save Date"}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={deleteTarget?.type === "unit" ? "Delete Unit" : "Delete Chapter"}
        message={`Delete "${deleteTarget?.label || ""}"? ${
          deleteTarget?.type === "unit"
            ? "All chapters inside this unit will also be removed."
            : "This chapter will be removed from your syllabus."
        }`}
        confirmText="Delete"
        confirmVariant="danger"
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

export default SyllabusPage;
