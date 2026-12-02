import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Pencil,
  Plus,
  Sparkles,
  Target,
  Trash2,
} from 'lucide-react';
import Modal from '../ui/Modal.jsx';
import { SkeletonGroup } from '../ui/SkeletonLoader.jsx';
import useChapterStore, { filterChapters } from '../../stores/chapterStore.js';
import useToastStore from '../../stores/toastStore.js';
import useSoundStore from '../../stores/soundStore.js';
import useUserStore from '../../stores/userStore.js';
import { playSound } from '../../utils/sounds.js';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'ongoing', label: 'Ongoing' },
  { id: 'pending', label: 'Pending' },
  { id: 'completed', label: 'Completed' },
];

const STATUS_OPTIONS = [
  { value: 'pending', label: 'Pending' },
  { value: 'ongoing', label: 'Ongoing' },
  { value: 'completed', label: 'Completed' },
];

const statusStyles = {
  pending: 'border-[#E7DCCF] bg-[#F3F4F6] text-[#6B7280]',
  ongoing: 'border-[#E7DCCF] bg-[#FEF3C7] text-[#D97706]',
  completed: 'border-[#E7DCCF] bg-[#DCFCE7] text-[#15803D]',
};

function getErrorMessage(error, fallback) {
  return error?.response?.data?.message || error?.message || fallback;
}

function ChapterCard({
  chapter,
  isCurrent,
  onStatusChange,
  onSelectCurrent,
  onEdit,
  onDelete,
}) {
  return (
    <article
      className={`rounded-3xl bg-[#FFFCF7] p-5 shadow-warm transition-all ${
        isCurrent
          ? 'border border-[#D97706] ring-1 ring-[#D97706]/30'
          : 'border border-[#E7DCCF]'
      }`}
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-[#FFF8F0] px-2.5 py-1 font-['JetBrains_Mono'] text-sm font-semibold tabular-nums text-[#B45309]">
              Ch. {chapter.chapterNumber}
            </span>
            {isCurrent ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF1D6] px-2.5 py-1 text-xs font-semibold text-[#B45309]">
                <Target size={13} aria-hidden="true" />
                Current Target
              </span>
            ) : null}
            {chapter.status === 'completed' && chapter.xpAwarded ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2.5 py-1 text-xs font-semibold text-[#15803D]">
                <Sparkles size={13} aria-hidden="true" />
                <span className="font-['JetBrains_Mono'] tabular-nums">
                  +100 XP
                </span>
              </span>
            ) : null}
          </div>
          <h3 className="mt-3 text-lg font-semibold text-[#3B2F2F]">
            {chapter.title}
          </h3>
          {chapter.description ? (
            <p className="mt-1 text-sm leading-6 text-[#7C6A5D]">
              {chapter.description}
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={chapter.status}
            onChange={(event) => onStatusChange(event.target.value)}
            aria-label={`Status for chapter ${chapter.chapterNumber}`}
            className={`rounded-xl border px-3 py-2 text-sm font-medium outline-none transition-all active:scale-95 ${statusStyles[chapter.status] || statusStyles.pending}`}
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={onEdit}
            aria-label={`Edit chapter ${chapter.chapterNumber}`}
            className="rounded-xl border border-[#E7DCCF] bg-[#FFF8F0] p-2 text-[#7C6A5D] transition-all hover:border-[#D97706] hover:text-[#B45309] active:scale-95"
          >
            <Pencil size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            aria-label={`Delete chapter ${chapter.chapterNumber}`}
            className="rounded-xl border border-[#E7DCCF] bg-[#FFF8F0] p-2 text-[#7C6A5D] transition-all hover:border-red-300 hover:bg-red-50 hover:text-red-600 active:scale-95"
          >
            <Trash2 size={16} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E7DCCF] pt-4">
        <button
          type="button"
          onClick={onSelectCurrent}
          disabled={isCurrent}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all active:scale-95 ${
            isCurrent
              ? 'cursor-default bg-[#F3F4F6] text-[#6B7280]'
              : 'bg-[#D97706] text-white hover:bg-[#B45309]'
          }`}
        >
          <BookOpen size={16} aria-hidden="true" />
          {isCurrent ? 'Studying Now' : 'Study This'}
        </button>
        {chapter.completedAt ? (
          <span className="text-xs font-medium text-[#15803D]">
            Completed on{' '}
            {new Date(chapter.completedAt).toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            })}
          </span>
        ) : null}
      </div>
    </article>
  );
}

function ChapterFormModal({ chapter, onClose, onSubmit }) {
  const [chapterNumber, setChapterNumber] = useState(
    chapter?.chapterNumber ?? '',
  );
  const [title, setTitle] = useState(chapter?.title || '');
  const [description, setDescription] = useState(chapter?.description || '');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);

    try {
      await onSubmit({
        chapterNumber: Number(chapterNumber),
        title: title.trim(),
        description: description.trim(),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen onClose={onClose} title={chapter ? 'Edit Chapter' : 'Add Chapter'}>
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
            maxLength={120}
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
            Description
            <span className="ml-1 text-xs font-normal text-[#6B7280]">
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
            disabled={isSubmitting}
            className="inline-flex flex-1 items-center justify-center rounded-xl bg-[#D97706] px-4 py-2.5 font-semibold text-white transition-colors hover:bg-[#B45309] active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting
              ? 'Saving...'
              : chapter
                ? 'Save Changes'
                : 'Add Chapter'}
          </button>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="inline-flex flex-1 items-center justify-center rounded-xl border border-[#E7DCCF] bg-[#FFF8F0] px-4 py-2.5 font-semibold text-[#7C6A5D] transition-colors hover:bg-[#F3F4F6] active:scale-95 disabled:opacity-60"
          >
            Cancel
          </button>
        </div>
      </form>
    </Modal>
  );
}

function ChapterManager({ subjectId, subjectTitle = 'Subject' }) {
  const chapters = useChapterStore((state) => state.chapters);
  const stats = useChapterStore((state) => state.stats);
  const activeFilter = useChapterStore((state) => state.activeFilter);
  const currentStudyingChapter = useChapterStore(
    (state) => state.currentStudyingChapter,
  );
  const isLoading = useChapterStore((state) => state.isLoading);
  const fetchChapters = useChapterStore((state) => state.fetchChapters);
  const addChapter = useChapterStore((state) => state.addChapter);
  const editChapter = useChapterStore((state) => state.editChapter);
  const updateStatus = useChapterStore((state) => state.updateStatus);
  const selectCurrentStudyChapter = useChapterStore(
    (state) => state.selectCurrentStudyChapter,
  );
  const deleteChapter = useChapterStore((state) => state.deleteChapter);
  const setFilter = useChapterStore((state) => state.setFilter);
  const addToast = useToastStore((state) => state.addToast);
  const fetchUser = useUserStore((state) => state.fetchUser);
  const soundEnabled = useSoundStore((state) => state.soundEnabled);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingChapter, setEditingChapter] = useState(null);
  const [chapterToDelete, setChapterToDelete] = useState(null);

  useEffect(() => {
    fetchChapters(subjectId).catch((error) => {
      addToast(getErrorMessage(error, 'Unable to load chapters'), 'error');
    });
  }, [addToast, fetchChapters, subjectId]);

  const visibleChapters = useMemo(
    () => filterChapters(chapters, activeFilter),
    [chapters, activeFilter],
  );

  const statCards = [
    {
      key: 'total',
      label: 'Total',
      value: stats.total,
      className: 'bg-[#FFF8F0] text-[#3B2F2F]',
    },
    {
      key: 'completed',
      label: 'Completed',
      value: stats.completed,
      className: 'bg-[#DCFCE7] text-[#15803D]',
    },
    {
      key: 'ongoing',
      label: 'Ongoing',
      value: stats.ongoing,
      className: 'bg-[#FEF3C7] text-[#D97706]',
    },
    {
      key: 'pending',
      label: 'Pending',
      value: stats.pending,
      className: 'bg-[#F3F4F6] text-[#6B7280]',
    },
  ];

  const handleOpenAdd = () => {
    setEditingChapter(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (chapter) => {
    setEditingChapter(chapter);
    setIsFormOpen(true);
  };

  const handleSubmit = async (formData) => {
    try {
      if (editingChapter) {
        await editChapter(editingChapter._id, formData);
        addToast('Chapter updated', 'success');
      } else {
        await addChapter({ ...formData, subjectId });
        addToast('Chapter added', 'success');
      }
      setIsFormOpen(false);
    } catch (error) {
      addToast(getErrorMessage(error, 'Unable to save chapter'), 'error');
    }
  };

  const handleStatusChange = async (chapterId, status) => {
    try {
      const earnedXp = await updateStatus(chapterId, status);
      void fetchUser();

      if (earnedXp > 0) {
        addToast(`+${earnedXp} XP! Chapter completed`, 'xp');
        playSound('xpEarned', soundEnabled);
      } else {
        addToast('Chapter status updated', 'success');
      }
    } catch (error) {
      addToast(
        getErrorMessage(error, 'Unable to update chapter status'),
        'error',
      );
    }
  };

  const handleSelectCurrent = async (chapterId) => {
    try {
      await selectCurrentStudyChapter(chapterId);
      addToast('Study target updated', 'success');
    } catch (error) {
      addToast(getErrorMessage(error, 'Unable to set study target'), 'error');
    }
  };

  const handleDelete = async () => {
    if (!chapterToDelete) return;

    try {
      await deleteChapter(chapterToDelete._id);
      addToast('Chapter deleted', 'info');
      setChapterToDelete(null);
    } catch (error) {
      addToast(getErrorMessage(error, 'Unable to delete chapter'), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-[#E7DCCF] bg-[#FFFCF7] p-6 shadow-warm">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="flex items-center gap-2 text-3xl font-bold text-[#3B2F2F]">
              <BookOpen size={30} className="text-[#D97706]" aria-hidden="true" />
              {subjectTitle} Chapters
            </h1>
            <p className="mt-1 text-[#7C6A5D]">
              Break your subject into chapters and track every step.
            </p>
          </div>
          <button
            type="button"
            onClick={handleOpenAdd}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#D97706] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#B45309] active:scale-95"
          >
            <Plus size={18} aria-hidden="true" />
            Add Chapter
          </button>
        </div>
        <Link
          to="/subjects"
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-[#B45309] transition-colors hover:text-[#3B2F2F] active:scale-95"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Back to subjects
        </Link>
      </section>

      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {statCards.map((card) => (
          <div
            key={card.key}
            className={`rounded-2xl border border-[#E7DCCF] p-4 shadow-warm ${card.className}`}
          >
            <p className="text-xs font-semibold uppercase tracking-wide opacity-70">
              {card.label}
            </p>
            <p className="mt-2 font-['JetBrains_Mono'] text-3xl font-bold tabular-nums">
              {card.value}
            </p>
          </div>
        ))}
      </section>

      <section className="flex flex-wrap items-center gap-2" aria-label="Filter chapters">
        {FILTERS.map((filter) => {
          const isActive = activeFilter === filter.id;

          return (
            <button
              key={filter.id}
              type="button"
              onClick={() => setFilter(filter.id)}
              aria-pressed={isActive}
              className={`inline-flex items-center rounded-full border px-4 py-2 text-sm font-medium transition-all active:scale-95 ${
                isActive
                  ? 'border-[#3B2F2F] bg-[#3B2F2F] text-[#FFF8F0]'
                  : 'border-[#E7DCCF] bg-[#FFFCF7] text-[#6B7280] hover:border-[#D97706] hover:text-[#B45309]'
              }`}
            >
              {filter.label}
              <span
                className={`ml-1.5 font-['JetBrains_Mono'] text-xs tabular-nums ${isActive ? 'text-[#FFF8F0]/70' : 'text-[#6B7280]'}`}
              >
                {filter.id === 'all' ? stats.total : stats[filter.id]}
              </span>
            </button>
          );
        })}
      </section>

      {currentStudyingChapter ? (
        <section className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#D97706] bg-[#FFF1D6] p-4 text-[#B45309]">
          <Target size={20} aria-hidden="true" />
          <p className="text-sm font-medium">
            Current target:{' '}
            <span className="font-semibold">
              <span className="font-['JetBrains_Mono'] tabular-nums">
                Ch. {currentStudyingChapter.chapterNumber}
              </span>{' '}
              · {currentStudyingChapter.title}
            </span>
          </p>
        </section>
      ) : null}

      <section className="space-y-4">
        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2">
            <SkeletonGroup
              count={4}
              variant="card"
              className="h-40 rounded-3xl"
            />
          </div>
        ) : visibleChapters.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#E7DCCF] bg-[#FFFCF7] p-10 text-center">
            <BookOpen size={48} className="mx-auto text-[#D97706]" aria-hidden="true" />
            <h2 className="mt-4 text-xl font-semibold text-[#3B2F2F]">
              {chapters.length === 0
                ? 'No chapters yet'
                : `No ${activeFilter} chapters`}
            </h2>
            <p className="mt-2 text-sm text-[#7C6A5D]">
              {chapters.length === 0
                ? 'Add your first chapter to start tracking progress.'
                : 'Try a different filter to see more chapters.'}
            </p>
            {chapters.length === 0 ? (
              <button
                type="button"
                onClick={handleOpenAdd}
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#D97706] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#B45309] active:scale-95"
              >
                <Plus size={16} aria-hidden="true" />
                Add first chapter
              </button>
            ) : null}
          </div>
        ) : (
          visibleChapters.map((chapter) => (
            <ChapterCard
              key={chapter._id}
              chapter={chapter}
              isCurrent={chapter.isCurrent}
              onStatusChange={(status) => handleStatusChange(chapter._id, status)}
              onSelectCurrent={() => handleSelectCurrent(chapter._id)}
              onEdit={() => handleOpenEdit(chapter)}
              onDelete={() => setChapterToDelete(chapter)}
            />
          ))
        )}
      </section>

      {isFormOpen ? (
        <ChapterFormModal
          key={editingChapter?._id || 'new'}
          chapter={editingChapter}
          onClose={() => setIsFormOpen(false)}
          onSubmit={handleSubmit}
        />
      ) : null}

      <Modal
        isOpen={Boolean(chapterToDelete)}
        onClose={() => setChapterToDelete(null)}
        title="Delete Chapter"
      >
        <div className="space-y-5 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
            <AlertTriangle size={26} aria-hidden="true" />
          </div>
          <p className="text-sm leading-6 text-[#3B2F2F]">
            Delete <strong>{chapterToDelete?.title}</strong>? This cannot be
            undone.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => setChapterToDelete(null)}
              className="inline-flex flex-1 items-center justify-center rounded-xl border border-[#E7DCCF] bg-[#FFF8F0] px-4 py-2.5 font-semibold text-[#7C6A5D] transition-colors hover:bg-[#F3F4F6] active:scale-95"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDelete}
              className="inline-flex flex-1 items-center justify-center rounded-xl bg-red-500 px-4 py-2.5 font-semibold text-white transition-colors hover:bg-red-600 active:scale-95"
            >
              Delete
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default ChapterManager;
