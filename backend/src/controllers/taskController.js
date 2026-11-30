import Task from "../models/Task.js";
import Subject from "../models/Subject.js";
import { addXP } from "../utils/xpUtils.js";
import { checkAndUnlockBadges } from "../utils/badgeUtils.js";
import { updateStreak } from "../utils/streakUtils.js";

export async function getTasks(req, res, next) {
  try {
    const { subjectId, status } = req.query;
    const query = { userId: req.user._id };

    if (subjectId) query.subjectId = subjectId;
    if (status) query.status = status;

    const tasks = await Task.find(query)
      .populate("subjectId")
      .sort({ createdAt: -1 });
    res.json({ tasks });
  } catch (error) {
    next(error);
  }
}

export async function createTask(req, res, next) {
  try {
    const { subjectId, title } = req.body;

    if (!subjectId || !title) {
      return res
        .status(400)
        .json({ message: "Subject and title are required" });
    }

    const subject = await Subject.findOne({
      _id: subjectId,
      userId: req.user._id,
    });
    if (!subject) {
      return res.status(404).json({ message: "Subject not found" });
    }

    const task = await Task.create({
      userId: req.user._id,
      subjectId,
      title,
    });

    res.status(201).json({ task });
  } catch (error) {
    next(error);
  }
}

export async function completeTask(req, res, next) {
  try {
    const { id } = req.params;
    const task = await Task.findOne({ _id: id, userId: req.user._id });

    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    if (task.status === "completed") {
      return res.status(400).json({ message: "Task is already completed" });
    }

    task.status = "completed";
    task.completedAt = new Date();
    await task.save();

    const xpResult = await addXP(req.user._id, task.xpReward || 100);
    const newlyUnlockedBadges = await checkAndUnlockBadges(req.user._id, {
      completedAt: task.completedAt,
      perfectPomodoro: false,
    });

    res.json({
      task,
      xpEarned: task.xpReward || 100,
      newlyUnlockedBadges,
      leveledUp: xpResult.leveledUp,
      newLevel: xpResult.newLevel,
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteTask(req, res, next) {
  try {
    const { id } = req.params;
    const task = await Task.findOne({ _id: id, userId: req.user._id });

    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    await Task.deleteOne({ _id: id, userId: req.user._id });
    res.json({ message: "Task deleted" });
  } catch (error) {
    next(error);
  }
}

/**
 * @desc    Bulk create tasks for a subject
 * @route   POST /api/tasks/bulk
 * @access  Private
 */
export async function bulkCreateTasks(req, res) {
  try {
    const { subjectId, taskTitles } = req.body;
    const userId = req.user._id;

    if (
      !subjectId ||
      !Array.isArray(taskTitles) ||
      taskTitles.length === 0 ||
      taskTitles.some((title) => typeof title !== "string" || !title.trim())
    ) {
      return res.status(400).json({
        success: false,
        error: "Subject ID and an array of task titles are required.",
      });
    }

    const subject = await Subject.findOne({ _id: subjectId, userId });
    if (!subject) {
      return res
        .status(404)
        .json({ success: false, error: "Subject not found." });
    }

    // Format tasks for Mongoose insertMany
    const taskDocs = taskTitles.map((title) => ({
      userId,
      subjectId,
      title: title.trim(),
      status: "pending",
      xpReward: 100,
    }));

    const createdTasks = await Task.insertMany(taskDocs);

    return res.status(201).json({
      success: true,
      count: createdTasks.length,
      tasks: createdTasks,
    });
  } catch (error) {
    console.error("Bulk Task Creation Error:", error);
    return res.status(500).json({
      success: false,
      error: "Failed to create AI tasks.",
    });
  }
}

// Export bulkCreateTasks alongside your existing task controllers
