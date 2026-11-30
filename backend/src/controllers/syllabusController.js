import { PDFParse } from "pdf-parse";
import { GoogleGenerativeAI } from "@google/generative-ai";
import Subject from "../models/Subject.js";
import Task from "../models/Task.js";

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

export { parseSyllabusText, parseSyllabusPdf, bulkSaveSyllabus };
