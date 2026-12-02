import { create } from 'zustand';
import api from '../utils/api.js';

const EMPTY_STATS = { total: 0, completed: 0, ongoing: 0, pending: 0 };
const CHAPTER_STATUSES = ['pending', 'ongoing', 'completed'];
const FILTERS = ['all', 'ongoing', 'pending', 'completed'];

function calculateStats(chapters) {
  const stats = { ...EMPTY_STATS, total: chapters.length };

  for (const chapter of chapters) {
    const status = CHAPTER_STATUSES.includes(chapter.status)
      ? chapter.status
      : 'pending';
    stats[status] += 1;
  }

  return stats;
}

function sortChapters(chapters) {
  return [...chapters].sort(
    (first, second) =>
      Number(first.chapterNumber) - Number(second.chapterNumber),
  );
}

function buildChapterState(chapters, currentStudyingChapter) {
  return {
    chapters,
    stats: calculateStats(chapters),
    currentStudyingChapter:
      currentStudyingChapter === undefined
        ? chapters.find((chapter) => chapter.isCurrent) || null
        : currentStudyingChapter,
  };
}

function getErrorMessage(error, fallback) {
  return error?.response?.data?.message || error?.message || fallback;
}

export function filterChapters(chapters, filter) {
  if (!FILTERS.includes(filter) || filter === 'all') return chapters;
  return chapters.filter((chapter) => chapter.status === filter);
}

const useChapterStore = create((set, get) => ({
  chapters: [],
  stats: { ...EMPTY_STATS },
  activeFilter: 'all',
  currentStudyingChapter: null,
  isLoading: false,
  error: null,

  fetchChapters: async (subjectId) => {
    set({ isLoading: true, error: null });

    try {
      const { data } = await api.get(`/api/chapters/subject/${subjectId}`);
      const chapters = sortChapters(data.chapters || []);
      set({ ...buildChapterState(chapters), isLoading: false });
      return chapters;
    } catch (error) {
      set({
        ...buildChapterState([]),
        isLoading: false,
        error: getErrorMessage(error, 'Unable to load chapters'),
      });
      throw error;
    }
  },

  addChapter: async (formData) => {
    const previousChapters = get().chapters;
    const optimisticChapter = {
      _id: `temp-${Date.now()}`,
      subjectId: formData.subjectId,
      chapterNumber: Number(formData.chapterNumber),
      title: String(formData.title || '').trim(),
      description: String(formData.description || '').trim(),
      status: 'pending',
      isCurrent: false,
      xpAwarded: false,
      completedAt: null,
    };
    const optimisticChapters = sortChapters([
      ...previousChapters,
      optimisticChapter,
    ]);

    set({ ...buildChapterState(optimisticChapters), error: null });

    try {
      const { data } = await api.post('/api/chapters', formData);
      const chapters = sortChapters([
        ...get().chapters.filter(
          (chapter) => chapter._id !== optimisticChapter._id,
        ),
        data.chapter,
      ]);
      set({ ...buildChapterState(chapters), error: null });
      return data.chapter;
    } catch (error) {
      set({
        ...buildChapterState(previousChapters),
        error: getErrorMessage(error, 'Unable to add chapter'),
      });
      throw error;
    }
  },

  editChapter: async (chapterId, formData) => {
    const previousChapters = get().chapters;
    const optimisticChapters = sortChapters(
      previousChapters.map((chapter) =>
        chapter._id === chapterId
          ? {
              ...chapter,
              chapterNumber: Number(formData.chapterNumber),
              title: String(formData.title || '').trim(),
              description: String(formData.description || '').trim(),
            }
          : chapter,
      ),
    );

    set({ ...buildChapterState(optimisticChapters), error: null });

    try {
      const { data } = await api.put(`/api/chapters/${chapterId}`, formData);
      const chapters = sortChapters(
        get().chapters.map((chapter) =>
          chapter._id === chapterId ? data.chapter : chapter,
        ),
      );
      set({ ...buildChapterState(chapters), error: null });
      return data.chapter;
    } catch (error) {
      set({
        ...buildChapterState(previousChapters),
        error: getErrorMessage(error, 'Unable to update chapter'),
      });
      throw error;
    }
  },

  updateStatus: async (chapterId, status) => {
    const previousChapters = get().chapters;
    const optimisticChapters = previousChapters.map((chapter) =>
      chapter._id === chapterId
        ? {
            ...chapter,
            status,
            completedAt:
              status === 'completed'
                ? chapter.completedAt || new Date().toISOString()
                : null,
          }
        : chapter,
    );

    set({ ...buildChapterState(optimisticChapters), error: null });

    try {
      const { data } = await api.patch(`/api/chapters/${chapterId}/status`, {
        status,
      });
      const chapters = get().chapters.map((chapter) =>
        chapter._id === chapterId ? data.chapter : chapter,
      );
      set({ ...buildChapterState(chapters), error: null });
      return data.earnedXp || 0;
    } catch (error) {
      set({
        ...buildChapterState(previousChapters),
        error: getErrorMessage(error, 'Unable to update chapter status'),
      });
      throw error;
    }
  },

  selectCurrentStudyChapter: async (chapterId) => {
    const previousChapters = get().chapters;
    const optimisticChapters = previousChapters.map((chapter) => ({
      ...chapter,
      isCurrent: chapter._id === chapterId,
      status:
        chapter._id === chapterId && chapter.status === 'pending'
          ? 'ongoing'
          : chapter.status,
    }));

    set({ ...buildChapterState(optimisticChapters), error: null });

    try {
      const { data } = await api.patch(
        `/api/chapters/${chapterId}/set-current`,
      );
      const chapters = get().chapters.map((chapter) =>
        chapter._id === chapterId ? data.chapter : chapter,
      );
      set({ ...buildChapterState(chapters), error: null });
      return data.chapter;
    } catch (error) {
      set({
        ...buildChapterState(previousChapters),
        error: getErrorMessage(error, 'Unable to set study target'),
      });
      throw error;
    }
  },

  deleteChapter: async (chapterId) => {
    const previousChapters = get().chapters;
    const removedChapter = previousChapters.find(
      (chapter) => chapter._id === chapterId,
    );
    const remainingChapters = previousChapters.filter(
      (chapter) => chapter._id !== chapterId,
    );

    set({
      ...buildChapterState(
        remainingChapters,
        removedChapter?.isCurrent ? null : undefined,
      ),
      error: null,
    });

    try {
      await api.delete(`/api/chapters/${chapterId}`);
      set({
        ...buildChapterState(
          get().chapters.filter((chapter) => chapter._id !== chapterId),
          removedChapter?.isCurrent ? null : undefined,
        ),
        error: null,
      });
    } catch (error) {
      set({
        ...buildChapterState(previousChapters),
        error: getErrorMessage(error, 'Unable to delete chapter'),
      });
      throw error;
    }
  },

  setFilter: (filter) => {
    set({ activeFilter: FILTERS.includes(filter) ? filter : 'all' });
  },

  clearError: () => set({ error: null }),
}));

export default useChapterStore;
