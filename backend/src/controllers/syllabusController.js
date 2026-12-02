import { PDFParse } from "pdf-parse";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { isValidObjectId } from "mongoose";
import Subject from "../models/Subject.js";
import Task from "../models/Task.js";
import Unit from "../models/Unit.js";
import Chapter from "../models/Chapter.js";
import { addXP } from "../utils/xpUtils.js";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const allowedColors = new Set([
  "#8B5CF6",
  "#3B2F2F",
  "#10B981",
  "#F59E0B",
  "#EF4444",
  "#EC4899",
  "#06B6D4",
  "#F97316",
]);
const allowedIcons = new Set([
  "📚",
  "📐",
  "⚛️",
  "💻",
  "🎨",
  "🎵",
  "🌍",
  "🧪",
  "📖",
  "🏛️",
  "💡",
  "🔬",
]);

const normalizeSyllabusData = (data) => {
  if (!data || !Array.isArray(data.subjects) || data.subjects.length === 0) {
    throw new Error("AI returned an invalid response structure.");
  }

  const subjects = data.subjects.map((item) => {
    if (
      !item ||
      typeof item.name !== "string" ||
      !item.name.trim() ||
      !Array.isArray(item.tasks) ||
      item.tasks.length === 0 ||
      item.tasks.some((task) => typeof task !== "string" || !task.trim())
    ) {
      throw new Error("AI returned an invalid response structure.");
    }

    return {
      name: item.name.trim(),
      color: allowedColors.has(item.color) ? item.color : "#8B5CF6",
      icon: allowedIcons.has(item.icon) ? item.icon : "📚",
      tasks: item.tasks.map((task) => task.trim()),
    };
  });

  return { subjects };
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Helper to prompt Gemini API and parse JSON output
 */
const parseSyllabusWithAI = async (syllabusText) => {
  const model = genAI.getGenerativeModel({ model: "gemini-3.7-flash" });

  const prompt = `
    You are an expert academic curriculum and study planner assistant.
    Analyze the following syllabus text and extract all subjects along with their study tasks.

    SYLLABUS TEXT:
    """
    ${syllabusText}
    """

    INSTRUCTIONS:
    1. Identify every distinct subject/course in the syllabus. Do not merge separate subjects.
    2. Preserve the complete hierarchy: modules, units, chapters, lessons, sections, subtopics, labs, assignments, readings, exams, and named learning outcomes.
    3. Create at least one task for every distinct chapter, topic, and subtopic. Do not skip, summarize, or combine separate syllabus items just to reduce the task count.
    4. Turn large items into a sequence of specific, actionable tasks suitable for separate 25-minute Pomodoro sessions. Include the exact chapter or subtopic in each task title so its source is clear.
    5. Keep the original order from the syllabus and use hierarchical prefixes when useful, such as "Unit 1 > Chapter 2 > Vectors: Review vector notation".
    6. Include at least one explicit "Revision:" task for every chapter or major topic, while retaining all original study items.
    7. Include syllabus activities such as lectures, readings, problem sets, projects, labs, quizzes, exams, and revision requirements as tasks when they are present.
    8. Do not impose an arbitrary task limit. Completeness is more important than brevity.
    9. Select an appropriate hex color for each subject from this palette: ["#8B5CF6", "#3B2F2F", "#10B981", "#F59E0B", "#EF4444", "#EC4899", "#06B6D4", "#F97316"].
    10. Select an appropriate single emoji icon for each subject from this list: ["📚", "📐", "⚛️", "💻", "🎨", "🎵", "🌍", "🧪", "📖", "🏛️", "💡", "🔬"].

    OUTPUT FORMAT:
    Return ONLY a valid JSON object matching this EXACT structure with NO markdown code fences, NO extra text:
    {
      "subjects": [
        {
          "name": "Subject Name",
          "color": "#8B5CF6",
          "icon": "📚",
          "tasks": [
            "Unit 1 > Chapter 1 > Kinematics: Review definitions and terminology",
            "Unit 1 > Chapter 1 > Kinematics > Vectors: Study vector addition and components",
            "Unit 1 > Chapter 1 > Kinematics: Solve the assigned practice problems",
            "Revision: Summarize Unit 1 > Chapter 1 key concepts and formulas"
          ]
        }
      ]
    }
  `;

  const result = await model.generateContent(prompt);
  const responseText = result.response.text().trim();

  // Clean any markdown wrapper
  const cleanedJson = responseText
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();

  try {
    return normalizeSyllabusData(JSON.parse(cleanedJson));
  } catch (err) {
    console.error("Failed to parse AI response:", responseText);
    throw new Error("AI returned an invalid response structure.");
  }
};

/**
 * @desc    Parse pasted syllabus text
 * @route   POST /api/syllabus/parse-text
 * @access  Private
 */
const parseSyllabusText = async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || text.trim().length < 20) {
      return res.status(400).json({
        success: false,
        error: "Please provide a valid syllabus text (at least 20 characters).",
      });
    }

    const aiData = await parseSyllabusWithAI(text);
    return res.status(200).json({ success: true, data: aiData });
  } catch (error) {
    console.error("Parse Syllabus Text Error:", error);
    return res.status(500).json({
      success: false,
      error: error.message || "Failed to process syllabus text.",
    });
  }
};

/**
 * @desc    Parse uploaded syllabus PDF
 * @route   POST /api/syllabus/parse-pdf
 * @access  Private
 */
const parseSyllabusPdf = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: "Please upload a PDF file.",
      });
    }

    // Extract text from PDF buffer
    const parser = new PDFParse({ data: req.file.buffer });
    const pdfData = await parser.getText();
    await parser.destroy();
    const extractedText = pdfData.text;

    if (!extractedText || extractedText.trim().length < 20) {
      return res.status(400).json({
        success: false,
        error:
          "Could not extract readable text from this PDF. Try pasting the text manually.",
      });
    }

    const aiData = await parseSyllabusWithAI(extractedText);
    return res.status(200).json({ success: true, data: aiData });
  } catch (error) {
    console.error("Parse Syllabus PDF Error:", error);
    return res.status(500).json({
      success: false,
      error: error.message || "Failed to process PDF file.",
    });
  }
};

/**
 * @desc    Bulk save imported subjects and tasks
 * @route   POST /api/syllabus/bulk-save
 * @access  Private
 */
const bulkSaveSyllabus = async (req, res) => {
  try {
    const { subjects } = req.body;
    const userId = req.user._id;

    if (!Array.isArray(subjects) || subjects.length === 0) {
      return res.status(400).json({
        success: false,
        error: "No subjects provided for saving.",
      });
    }

    let createdSubjectsCount = 0;
    let reusedSubjectsCount = 0;
    let createdTasksCount = 0;

    for (const item of subjects) {
      if (
        !item ||
        typeof item.name !== "string" ||
        !item.name.trim() ||
        !Array.isArray(item.tasks) ||
        item.tasks.length === 0 ||
        item.tasks.some((task) => typeof task !== "string")
      ) {
        continue;
      }

      const subjectName = item.name.trim();
      const taskTitles = item.tasks.map((task) => task.trim()).filter(Boolean);
      if (taskTitles.length === 0) continue;

      // Check if user already has a subject with this name (case-insensitive)
      let subject = await Subject.findOne({
        userId,
        name: { $regex: new RegExp(`^${escapeRegex(subjectName)}$`, "i") },
      });

      if (subject) {
        reusedSubjectsCount++;
      } else {
        // Create new subject
        subject = await Subject.create({
          userId,
          name: subjectName,
          color: item.color || "#8B5CF6",
          icon: item.icon || "📚",
        });
        createdSubjectsCount++;
      }

      // Bulk create tasks under this subject
      const taskDocs = taskTitles.map((title) => ({
        userId,
        subjectId: subject._id,
        title: title.trim(),
        status: "pending",
        xpReward: 100,
      }));

      if (taskDocs.length > 0) {
        const inserted = await Task.insertMany(taskDocs);
        createdTasksCount += inserted.length;
      }
    }

    return res.status(201).json({
      success: true,
      createdSubjectsCount,
      reusedSubjectsCount,
      createdTasksCount,
    });
  } catch (error) {
    console.error("Bulk Save Syllabus Error:", error);
    return res.status(500).json({
      success: false,
      error: "Failed to save imported syllabus data.",
    });
  }
};

const VALID_CHAPTER_STATUSES = ["not_started", "in_progress", "completed"];
const CHAPTER_COMPLETION_XP = 100;
const DAY_IN_MS = 1000 * 60 * 60 * 24;

function toPlain(document) {
  if (!document) return null;
  return typeof document.toObject === "function"
    ? document.toObject()
    : document;
}

function normalizeStatus(status) {
  if (status === "pending") return "not_started";
  if (status === "ongoing") return "in_progress";
  if (VALID_CHAPTER_STATUSES.includes(status)) return status;
  return "not_started";
}

function parsePositiveInteger(value) {
  const number = Number(value);
  return Number.isInteger(number) && number >= 1 ? number : null;
}

function parseHours(value) {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0.25 ? number : null;
}

function validTitle(value, maxLength = 150) {
  if (typeof value !== "string") return null;
  const title = value.trim();
  if (!title || title.length > maxLength) return null;
  return title;
}

function isDuplicateKeyError(error) {
  return error?.code === 11000;
}

async function findOwnedSubject(req, res, subjectId) {
  if (!isValidObjectId(subjectId)) {
    res.status(400).json({ message: "Invalid subject id" });
    return null;
  }

  const subject = await Subject.findOne({
    _id: subjectId,
    userId: req.user._id,
  });
  if (!subject) {
    res.status(404).json({ message: "Subject not found" });
    return null;
  }

  return subject;
}

function buildMetrics(subject, chapters) {
  const totalChapters = chapters.length;
  const completedChapters = chapters.filter(
    (chapter) => normalizeStatus(chapter.status) === "completed",
  ).length;
  const inProgressChapters = chapters.filter(
    (chapter) => normalizeStatus(chapter.status) === "in_progress",
  ).length;
  const notStartedChapters = chapters.filter(
    (chapter) => normalizeStatus(chapter.status) === "not_started",
  ).length;
  const totalEstimatedHours = chapters.reduce(
    (sum, chapter) => sum + (Number(chapter.estimatedHours) || 0),
    0,
  );
  const completedHours = chapters
    .filter((chapter) => normalizeStatus(chapter.status) === "completed")
    .reduce((sum, chapter) => sum + (Number(chapter.estimatedHours) || 0), 0);
  const remainingHours = Math.max(0, totalEstimatedHours - completedHours);

  let examCountdownDays = null;
  let examExpired = false;
  if (subject?.examDate) {
    const examTime = new Date(subject.examDate).getTime();
    if (Number.isFinite(examTime)) {
      const difference = examTime - Date.now();
      examCountdownDays = Math.max(0, Math.ceil(difference / DAY_IN_MS));
      examExpired = difference < 0;
    }
  }

  return {
    completionPercentage:
      totalChapters > 0 ? Math.round((completedChapters / totalChapters) * 100) : 0,
    totalChapters,
    completedChapters,
    inProgressChapters,
    notStartedChapters,
    totalEstimatedHours,
    totalHours: totalEstimatedHours,
    completedHours,
    remainingHours,
    examCountdownDays,
    examDaysRemaining: examCountdownDays,
    examExpired,
  };
}

function buildUnitPayload(unit, chapters) {
  const unitChapters = chapters
    .filter((chapter) => String(chapter.unitId) === String(unit._id))
    .sort(
      (first, second) =>
        (Number(first.chapterNumber) || 0) - (Number(second.chapterNumber) || 0),
    );
  const unitCompletedChapters = unitChapters.filter(
    (chapter) => normalizeStatus(chapter.status) === "completed",
  ).length;
  const unitEstimatedHours = unitChapters.reduce(
    (sum, chapter) => sum + (Number(chapter.estimatedHours) || 0),
    0,
  );

  return {
    ...toPlain(unit),
    chapters: unitChapters.map(toPlain),
    unitTotalChapters: unitChapters.length,
    unitCompletedChapters,
    unitProgressPercentage:
      unitChapters.length > 0
        ? Math.round((unitCompletedChapters / unitChapters.length) * 100)
        : 0,
    unitEstimatedHours,
    unitCompletedHours: unitChapters
      .filter((chapter) => normalizeStatus(chapter.status) === "completed")
      .reduce((sum, chapter) => sum + (Number(chapter.estimatedHours) || 0), 0),
  };
}

const getSyllabusBySubject = async (req, res, next) => {
  try {
    const subject = await findOwnedSubject(req, res, req.params.subjectId);
    if (!subject) return;

    const [units, chapters] = await Promise.all([
      Unit.find({ userId: req.user._id, subjectId: subject._id }).sort({
        order: 1,
        unitNumber: 1,
      }),
      Chapter.find({ userId: req.user._id, subjectId: subject._id }).sort({
        chapterNumber: 1,
      }),
    ]);

    const plainChapters = chapters.map((chapter) => ({
      ...toPlain(chapter),
      status: normalizeStatus(chapter.status),
    }));
    res.json({
      success: true,
      subject: toPlain(subject),
      units: units.map((unit) => buildUnitPayload(unit, plainChapters)),
      metrics: buildMetrics(subject, plainChapters),
    });
  } catch (error) {
    next(error);
  }
};

const createUnit = async (req, res, next) => {
  try {
    const subject = await findOwnedSubject(req, res, req.body.subjectId);
    if (!subject) return;

    const unitNumber = parsePositiveInteger(req.body.unitNumber);
    const title = validTitle(req.body.title);
    if (!unitNumber) {
      return res.status(400).json({ message: "Unit number must be a positive integer" });
    }
    if (!title) {
      return res.status(400).json({ message: "Unit title is required" });
    }

    try {
      const unit = await Unit.create({
        userId: req.user._id,
        subjectId: subject._id,
        unitNumber,
        title,
        description:
          typeof req.body.description === "string" ? req.body.description.trim() : "",
        order: parsePositiveInteger(req.body.order) || unitNumber,
      });
      return res.status(201).json({ success: true, unit: toPlain(unit) });
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        return res.status(400).json({ message: "Unit number already exists" });
      }
      throw error;
    }
  } catch (error) {
    next(error);
  }
};

const createSyllabusChapter = async (req, res, next) => {
  try {
    const subject = await findOwnedSubject(req, res, req.body.subjectId);
    if (!subject) return;

    if (!isValidObjectId(req.body.unitId)) {
      return res.status(400).json({ message: "Invalid unit id" });
    }

    const unit = await Unit.findOne({
      _id: req.body.unitId,
      userId: req.user._id,
      subjectId: subject._id,
    });
    if (!unit) {
      return res.status(404).json({ message: "Unit not found for this subject" });
    }

    const chapterNumber = parsePositiveInteger(req.body.chapterNumber);
    const title = validTitle(req.body.title);
    const estimatedHours = parseHours(req.body.estimatedHours ?? 1);
    if (!chapterNumber) {
      return res.status(400).json({ message: "Chapter number must be a positive integer" });
    }
    if (!title) {
      return res.status(400).json({ message: "Chapter title is required" });
    }
    if (!estimatedHours) {
      return res.status(400).json({ message: "Estimated hours must be at least 0.25" });
    }

    try {
      const chapter = await Chapter.create({
        userId: req.user._id,
        subjectId: subject._id,
        unitId: unit._id,
        chapterNumber,
        title,
        description:
          typeof req.body.description === "string" ? req.body.description.trim() : "",
        estimatedHours,
        order: parsePositiveInteger(req.body.order) || chapterNumber,
      });
      return res.status(201).json({ success: true, chapter: toPlain(chapter) });
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        return res.status(400).json({ message: "Chapter number already exists in this unit" });
      }
      throw error;
    }
  } catch (error) {
    next(error);
  }
};

const updateChapterStatus = async (req, res, next) => {
  try {
    const { chapterId } = req.params;
    const status = req.body.status;

    if (!isValidObjectId(chapterId)) {
      return res.status(400).json({ message: "Invalid chapter id" });
    }
    if (!VALID_CHAPTER_STATUSES.includes(status)) {
      return res.status(400).json({ message: "Invalid chapter status" });
    }

    let chapter = await Chapter.findOne({
      _id: chapterId,
      userId: req.user._id,
    });
    if (!chapter) {
      return res.status(404).json({ message: "Chapter not found" });
    }

    const previousStatus = chapter.status;
    const previousCompletedAt = chapter.completedAt || null;
    const now = new Date();
    let xpEarned = 0;
    let xpResult = null;

    if (status === "completed" && !chapter.xpAwarded) {
      const claimedChapter = await Chapter.findOneAndUpdate(
        { _id: chapterId, userId: req.user._id, xpAwarded: false },
        { $set: { status, xpAwarded: true, completedAt: now } },
        { new: true },
      );

      if (claimedChapter) {
        chapter = claimedChapter;
        xpEarned = CHAPTER_COMPLETION_XP;

        try {
          xpResult = await addXP(req.user._id, CHAPTER_COMPLETION_XP);
        } catch (error) {
          await Chapter.updateOne(
            { _id: chapterId, userId: req.user._id, xpAwarded: true },
            {
              $set: {
                status: previousStatus,
                xpAwarded: false,
                completedAt: previousCompletedAt,
              },
            },
          );
          throw error;
        }
      } else {
        chapter = await Chapter.findOne({ _id: chapterId, userId: req.user._id });
        chapter.status = status;
        chapter.completedAt = now;
        await chapter.save();
      }
    } else {
      chapter.status = status;
      chapter.completedAt = status === "completed" ? now : null;
      await chapter.save();
    }

    return res.json({
      success: true,
      chapter: toPlain(chapter),
      xpEarned,
      earnedXp: xpEarned,
      ...(xpResult
        ? {
            newXP: xpResult.newXP,
            newLevel: xpResult.newLevel,
            leveledUp: xpResult.leveledUp,
          }
        : {}),
    });
  } catch (error) {
    next(error);
  }
};

const updateExamDate = async (req, res, next) => {
  try {
    const subject = await findOwnedSubject(req, res, req.params.subjectId);
    if (!subject) return;

    const rawDate = req.body.examDate;
    if (rawDate === null || rawDate === "") {
      subject.examDate = null;
    } else {
      const examDate = new Date(rawDate);
      if (Number.isNaN(examDate.getTime())) {
        return res.status(400).json({ message: "Invalid exam date" });
      }
      subject.examDate = examDate;
    }

    await subject.save();
    const chapters = (await Chapter.find({
      userId: req.user._id,
      subjectId: subject._id,
    }).lean()).map((chapter) => ({
      ...chapter,
      status: normalizeStatus(chapter.status),
    }));

    res.json({
      success: true,
      subject: toPlain(subject),
      metrics: buildMetrics(subject, chapters),
    });
  } catch (error) {
    next(error);
  }
};

const updateUnit = async (req, res, next) => {
  try {
    const { unitId } = req.params;
    if (!isValidObjectId(unitId)) {
      return res.status(400).json({ message: "Invalid unit id" });
    }

    const unit = await Unit.findOne({ _id: unitId, userId: req.user._id });
    if (!unit) {
      return res.status(404).json({ message: "Unit not found" });
    }

    if (req.body.unitNumber !== undefined) {
      const unitNumber = parsePositiveInteger(req.body.unitNumber);
      if (!unitNumber) {
        return res.status(400).json({ message: "Unit number must be a positive integer" });
      }
      unit.unitNumber = unitNumber;
    }
    if (req.body.title !== undefined) {
      const title = validTitle(req.body.title);
      if (!title) return res.status(400).json({ message: "Unit title is required" });
      unit.title = title;
    }
    if (req.body.description !== undefined) {
      if (typeof req.body.description !== "string") {
        return res.status(400).json({ message: "Description must be text" });
      }
      unit.description = req.body.description.trim();
    }
    if (req.body.order !== undefined) {
      unit.order = Number(req.body.order) || 0;
    }

    try {
      await unit.save();
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        return res.status(400).json({ message: "Unit number already exists" });
      }
      throw error;
    }

    res.json({ success: true, unit: toPlain(unit) });
  } catch (error) {
    next(error);
  }
};

const deleteUnit = async (req, res, next) => {
  try {
    const { unitId } = req.params;
    if (!isValidObjectId(unitId)) {
      return res.status(400).json({ message: "Invalid unit id" });
    }

    const unit = await Unit.findOne({ _id: unitId, userId: req.user._id });
    if (!unit) {
      return res.status(404).json({ message: "Unit not found" });
    }

    await Chapter.deleteMany({ userId: req.user._id, unitId });
    await Unit.deleteOne({ _id: unitId, userId: req.user._id });

    res.json({ success: true, message: "Unit deleted" });
  } catch (error) {
    next(error);
  }
};

const updateSyllabusChapter = async (req, res, next) => {
  try {
    const { chapterId } = req.params;
    if (!isValidObjectId(chapterId)) {
      return res.status(400).json({ message: "Invalid chapter id" });
    }

    const chapter = await Chapter.findOne({
      _id: chapterId,
      userId: req.user._id,
    });
    if (!chapter) {
      return res.status(404).json({ message: "Chapter not found" });
    }

    if (req.body.unitId !== undefined && req.body.unitId !== String(chapter.unitId)) {
      if (!isValidObjectId(req.body.unitId)) {
        return res.status(400).json({ message: "Invalid unit id" });
      }
      const unit = await Unit.findOne({
        _id: req.body.unitId,
        userId: req.user._id,
        subjectId: chapter.subjectId,
      });
      if (!unit) {
        return res.status(404).json({ message: "Unit not found for this subject" });
      }
      chapter.unitId = unit._id;
    }

    if (req.body.chapterNumber !== undefined) {
      const chapterNumber = parsePositiveInteger(req.body.chapterNumber);
      if (!chapterNumber) {
        return res.status(400).json({ message: "Chapter number must be a positive integer" });
      }
      chapter.chapterNumber = chapterNumber;
    }
    if (req.body.title !== undefined) {
      const title = validTitle(req.body.title);
      if (!title) return res.status(400).json({ message: "Chapter title is required" });
      chapter.title = title;
    }
    if (req.body.description !== undefined) {
      if (typeof req.body.description !== "string") {
        return res.status(400).json({ message: "Description must be text" });
      }
      chapter.description = req.body.description.trim();
    }
    if (req.body.estimatedHours !== undefined) {
      const estimatedHours = parseHours(req.body.estimatedHours);
      if (!estimatedHours) {
        return res.status(400).json({ message: "Estimated hours must be at least 0.25" });
      }
      chapter.estimatedHours = estimatedHours;
    }
    if (req.body.order !== undefined) {
      chapter.order = Number(req.body.order) || 0;
    }

    try {
      await chapter.save();
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        return res.status(400).json({ message: "Chapter number already exists in this unit" });
      }
      throw error;
    }

    res.json({ success: true, chapter: toPlain(chapter) });
  } catch (error) {
    next(error);
  }
};

const deleteSyllabusChapter = async (req, res, next) => {
  try {
    const { chapterId } = req.params;
    if (!isValidObjectId(chapterId)) {
      return res.status(400).json({ message: "Invalid chapter id" });
    }

    const chapter = await Chapter.findOneAndDelete({
      _id: chapterId,
      userId: req.user._id,
    });
    if (!chapter) {
      return res.status(404).json({ message: "Chapter not found" });
    }

    res.json({ success: true, message: "Chapter deleted" });
  } catch (error) {
    next(error);
  }
};

export {
  parseSyllabusText,
  parseSyllabusPdf,
  bulkSaveSyllabus,
  getSyllabusBySubject,
  createUnit,
  createSyllabusChapter,
  updateChapterStatus,
  updateExamDate,
  updateUnit,
  deleteUnit,
  updateSyllabusChapter,
  deleteSyllabusChapter,
};
