import { create } from "zustand";
import api from "../utils/api.js";
import useToastStore from "./toastStore.js";
import useUserStore from "./userStore.js";

const EMPTY_METRICS = {
  completionPercentage: 0,
  totalChapters: 0,
  completedChapters: 0,
  inProgressChapters: 0,
  notStartedChapters: 0,
  totalHours: 0,
  completedHours: 0,
  remainingHours: 0,
  examDaysRemaining: null,
};

function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function getErrorMessage(error, fallback) {
  return error?.response?.data?.message || error?.message || fallback;
}

function calculateExamDays(subject) {
  if (!subject?.examDate) return null;
  const examTime = new Date(subject.examDate).getTime();
  if (!Number.isFinite(examTime)) return null;
  return Math.max(0, Math.ceil((examTime - Date.now()) / 86400000));
}

function calculateUnitMetrics(unit) {
  const chapters = Array.isArray(unit.chapters) ? unit.chapters : [];
  const completedChapters = chapters.filter(
    (chapter) => chapter.status === "completed",
  ).length;
  const estimatedHours = chapters.reduce(
    (sum, chapter) => sum + toNumber(chapter.estimatedHours),
    0,
  );

  return {
    ...unit,
    unitTotalChapters: chapters.length,
    unitCompletedChapters: completedChapters,
    unitProgressPercentage:
      chapters.length > 0
        ? Math.round((completedChapters / chapters.length) * 100)
        : 0,
    unitEstimatedHours: estimatedHours,
  };
}

function calculateMetrics(subject, units) {
  const chapters = units.flatMap((unit) =>
    Array.isArray(unit.chapters) ? unit.chapters : [],
  );
  const completedChapters = chapters.filter(
    (chapter) => chapter.status === "completed",
  ).length;
  const inProgressChapters = chapters.filter(
    (chapter) => chapter.status === "in_progress",
  ).length;
  const notStartedChapters = chapters.filter(
    (chapter) => chapter.status === "not_started",
  ).length;
  const totalHours = chapters.reduce(
    (sum, chapter) => sum + toNumber(chapter.estimatedHours),
    0,
  );
  const completedHours = chapters
    .filter((chapter) => chapter.status === "completed")
    .reduce((sum, chapter) => sum + toNumber(chapter.estimatedHours), 0);

  return {
    completionPercentage:
      chapters.length > 0
        ? Math.round((completedChapters / chapters.length) * 100)
        : 0,
    totalChapters: chapters.length,
    completedChapters,
    inProgressChapters,
    notStartedChapters,
    totalHours,
    completedHours,
    remainingHours: Math.max(0, totalHours - completedHours),
    examDaysRemaining: calculateExamDays(subject),
  };
}

function commitState(set, activeSubject, units) {
  set({
    activeSubject,
    units,
    metrics: calculateMetrics(activeSubject, units),
  });
}

function replaceById(items, id, nextItem) {
  return items.map((item) => (item._id === id ? nextItem : item));
}

const useSyllabusStore = create((set, get) => ({
  activeSubject: null,
  units: [],
  metrics: { ...EMPTY_METRICS },
  isLoading: false,
  error: null,

  fetchSyllabus: async (subjectId) => {
    set({ isLoading: true, error: null });

    try {
      const { data } = await api.get(`/api/syllabus/subject/${subjectId}`);
      const units = (data.units || []).map(calculateUnitMetrics);
      commitState(set, data.subject || null, units);
      set({ isLoading: false });
      return data;
    } catch (error) {
      commitState(set, null, []);
      set({
        isLoading: false,
        error: getErrorMessage(error, "Unable to load syllabus"),
      });
      throw error;
    }
  },

  createUnit: async (unitData) => {
    const previous = { subject: get().activeSubject, units: get().units };
    const optimisticUnit = calculateUnitMetrics({
      _id: `temp-unit-${Date.now()}`,
      subjectId: unitData.subjectId,
      unitNumber: Number(unitData.unitNumber),
      title: String(unitData.title || "").trim(),
      description: String(unitData.description || "").trim(),
      order: Number(unitData.unitNumber),
      chapters: [],
    });
    const optimisticUnits = [...previous.units, optimisticUnit];

    commitState(set, previous.subject, optimisticUnits);
    set({ error: null });

    try {
      const { data } = await api.post("/api/syllabus/unit", unitData);
      const units = replaceById(
        get().units,
        optimisticUnit._id,
        calculateUnitMetrics({ ...data.unit, chapters: [] }),
      );
      commitState(set, get().activeSubject, units);
      return data.unit;
    } catch (error) {
      commitState(set, previous.subject, previous.units);
      set({ error: getErrorMessage(error, "Unable to add unit") });
      throw error;
    }
  },

  createChapter: async (chapterData) => {
    const previous = { subject: get().activeSubject, units: get().units };
    const optimisticChapter = {
      _id: `temp-chapter-${Date.now()}`,
      subjectId: chapterData.subjectId,
      unitId: chapterData.unitId,
      chapterNumber: Number(chapterData.chapterNumber),
      title: String(chapterData.title || "").trim(),
      description: String(chapterData.description || "").trim(),
      estimatedHours: Number(chapterData.estimatedHours) || 1,
      status: "not_started",
      completedAt: null,
    };
    const optimisticUnits = get().units.map((unit) =>
      unit._id === chapterData.unitId
        ? calculateUnitMetrics({
            ...unit,
            chapters: [...(unit.chapters || []), optimisticChapter],
          })
        : unit,
    );

    commitState(set, previous.subject, optimisticUnits);
    set({ error: null });

    try {
      const { data } = await api.post("/api/syllabus/chapter", chapterData);
      const units = get().units.map((unit) =>
        unit._id === chapterData.unitId
          ? calculateUnitMetrics({
              ...unit,
              chapters: replaceById(
                unit.chapters || [],
                optimisticChapter._id,
                data.chapter,
              ),
            })
          : unit,
      );
      commitState(set, get().activeSubject, units);
      return data.chapter;
    } catch (error) {
      commitState(set, previous.subject, previous.units);
      set({ error: getErrorMessage(error, "Unable to add chapter") });
      throw error;
    }
  },

  updateChapterStatus: async (chapterId, status) => {
    const previous = { subject: get().activeSubject, units: get().units };
    const optimisticUnits = get().units.map((unit) =>
      calculateUnitMetrics({
        ...unit,
        chapters: (unit.chapters || []).map((chapter) =>
          chapter._id === chapterId
            ? {
                ...chapter,
                status,
                completedAt:
                  status === "completed"
                    ? chapter.completedAt || new Date().toISOString()
                    : null,
              }
            : chapter,
        ),
      }),
    );

    commitState(set, previous.subject, optimisticUnits);
    set({ error: null });

    try {
      const { data } = await api.patch(`/api/syllabus/chapter/${chapterId}/status`, {
        status,
      });
      const units = get().units.map((unit) =>
        calculateUnitMetrics({
          ...unit,
          chapters: (unit.chapters || []).map((chapter) =>
            chapter._id === chapterId ? data.chapter : chapter,
          ),
        }),
      );
      commitState(set, get().activeSubject, units);

      const earnedXp = data.xpEarned || 0;
      if (earnedXp > 0) {
        useToastStore.getState().addToast(`+${earnedXp} XP! Chapter completed`, "xp");
        void useUserStore.getState().fetchUser();
      }
      return earnedXp;
    } catch (error) {
      commitState(set, previous.subject, previous.units);
      set({ error: getErrorMessage(error, "Unable to update chapter status") });
      throw error;
    }
  },

  updateExamDate: async (subjectId, examDate) => {
    const previous = get().activeSubject;
    const optimisticSubject = { ...previous, examDate };
    commitState(set, optimisticSubject, get().units);
    set({ error: null });

    try {
      const { data } = await api.put(`/api/syllabus/subject/${subjectId}/exam-date`, {
        examDate,
      });
      commitState(set, data.subject || optimisticSubject, get().units);
      return data;
    } catch (error) {
      commitState(set, previous, get().units);
      set({ error: getErrorMessage(error, "Unable to update exam date") });
      throw error;
    }
  },

  deleteUnit: async (unitId) => {
    const previous = { subject: get().activeSubject, units: get().units };
    const optimisticUnits = previous.units.filter((unit) => unit._id !== unitId);
    commitState(set, previous.subject, optimisticUnits);
    set({ error: null });

    try {
      await api.delete(`/api/syllabus/unit/${unitId}`);
      return true;
    } catch (error) {
      commitState(set, previous.subject, previous.units);
      set({ error: getErrorMessage(error, "Unable to delete unit") });
      throw error;
    }
  },

  deleteChapter: async (unitId, chapterId) => {
    const previous = { subject: get().activeSubject, units: get().units };
    const optimisticUnits = previous.units.map((unit) =>
      unit._id === unitId
        ? calculateUnitMetrics({
            ...unit,
            chapters: (unit.chapters || []).filter(
              (chapter) => chapter._id !== chapterId,
            ),
          })
        : unit,
    );
    commitState(set, previous.subject, optimisticUnits);
    set({ error: null });

    try {
      await api.delete(`/api/syllabus/chapter/${chapterId}`);
      return true;
    } catch (error) {
      commitState(set, previous.subject, previous.units);
      set({ error: getErrorMessage(error, "Unable to delete chapter") });
      throw error;
    }
  },

  clearError: () => set({ error: null }),
}));

export default useSyllabusStore;
