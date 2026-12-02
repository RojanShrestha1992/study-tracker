import crypto from "crypto";
import User from "../models/User.js";
import Subject from "../models/Subject.js";
import Chapter from "../models/Chapter.js";
import StudySession from "../models/StudySession.js";
import Task from "../models/Task.js";
import UserBadge from "../models/UserBadge.js";
import Badge from "../models/Badge.js";
import { calculateLevel } from "../utils/xpUtils.js";

function buildLevelPayload(user) {
  const plainUser =
    user && typeof user.toObject === "function" ? user.toObject() : user;
  const levelData = calculateLevel(plainUser.totalXP || 0);

  return {
    ...plainUser,
    levelInfo: {
      level: levelData.level,
      title: levelData.title,
      currentLevelXP: levelData.currentLevelXP,
      nextLevelXP: levelData.nextLevelXP,
      progress: levelData.progress,
      xpNeededForNext: levelData.xpNeededForNext,
    },
  };
}

export async function getMe(req, res, next) {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    const user = await User.findById(req.user._id).lean();
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const payload = buildLevelPayload({ ...user, _id: user._id });
    res.json({ user: payload });
  } catch (error) {
    next(error);
  }
}

export async function updateUsername(req, res, next) {
  try {
    const { username } = req.body;
    const trimmedUsername = typeof username === "string" ? username.trim() : "";

    if (!trimmedUsername) {
      return res.status(400).json({ message: "Username is required" });
    }

    if (!/^[A-Za-z0-9_]{3,20}$/.test(trimmedUsername)) {
      return res.status(400).json({
        message:
          "Username must be 3-20 characters and contain only letters, numbers, and underscores",
      });
    }

    const existingUser = await User.findOne({
      name: new RegExp(`^${trimmedUsername}$`, "i"),
      _id: { $ne: req.user._id },
    });

    if (existingUser) {
      return res.status(400).json({ message: "Username already taken" });
    }

    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    user.name = trimmedUsername;
    await user.save();

    const payload = buildLevelPayload(user);
    res.json({ success: true, user: payload });
  } catch (error) {
    next(error);
  }
}

export async function updateSettings(req, res, next) {
  try {
    const {
      workDuration,
      shortBreak,
      longBreak,
      sessionsBeforeLongBreak,
      soundEnabled,
    } = req.body;
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (workDuration !== undefined) user.settings.workDuration = workDuration;
    if (shortBreak !== undefined) user.settings.shortBreak = shortBreak;
    if (longBreak !== undefined) user.settings.longBreak = longBreak;
    if (sessionsBeforeLongBreak !== undefined)
      user.settings.sessionsBeforeLongBreak = sessionsBeforeLongBreak;
    if (soundEnabled !== undefined) user.settings.soundEnabled = soundEnabled;

    await user.save();

    res.json({ message: "Settings updated", settings: user.settings });
  } catch (error) {
    next(error);
  }
}

export async function completeOnboarding(req, res, next) {
  try {
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { hasCompletedOnboarding: true },
      { new: true },
    );

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({
      success: true,
      message: "Onboarding marked as completed",
      hasCompletedOnboarding: true,
    });
  } catch (error) {
    next(error);
  }
}

export async function resetOnboarding(req, res, next) {
  try {
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { hasCompletedOnboarding: false },
      { new: true },
    );

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({
      success: true,
      message: "Onboarding reset successfully",
      hasCompletedOnboarding: false,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateAvatar(req, res, next) {
  try {
    const { avatar } = req.body;
    const allowedAvatars = Array.from(
      { length: 8 },
      (_, index) => `avatar${index + 1}`,
    );

    // Accept either a preset emoji key or an uploaded image URL.
    const isPreset = allowedAvatars.includes(avatar);
    const isUrl = typeof avatar === "string" && /^https?:\/\/.+/.test(avatar);

    if (!avatar || (!isPreset && !isUrl)) {
      return res.status(400).json({ message: "Invalid avatar" });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    user.avatar = avatar;
    await user.save();

    res.json({ message: "Avatar updated", avatar });
  } catch (error) {
    next(error);
  }
}

// Returns the auth parameters the frontend needs to upload a file directly to
// ImageKit (client-side upload). The signature is HMAC-SHA1 of expire+token
// signed with the ImageKit private key.
export async function getAvatarUploadAuth(req, res, next) {
  try {
    const publicKey = process.env.IMAGEKIT_PUBLIC_KEY;
    const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
    const urlEndpoint = process.env.IMAGEKIT_URL_ENDPOINT;

    if (!publicKey || !privateKey || !urlEndpoint) {
      return res.status(500).json({ message: "ImageKit is not configured" });
    }

    const token = crypto.randomUUID();
    const expire = Math.floor(Date.now() / 1000) + 60 * 10; // valid for 10 minutes
    const signature = crypto
      .createHmac("sha1", privateKey)
      .update(`${token}${expire}`)
      .digest("hex");

    res.json({ token, expire, signature, publicKey, urlEndpoint });
  } catch (error) {
    next(error);
  }
}

export async function deleteAccount(req, res, next) {
  try {
    const userId = req.user._id;

    await Promise.all([
      Subject.deleteMany({ userId }),
      Chapter.deleteMany({ userId }),
      Task.deleteMany({ userId }),
      StudySession.deleteMany({ userId }),
      UserBadge.deleteMany({ userId }),
      User.findByIdAndDelete(userId),
    ]);

    res.json({ success: true, message: "Account deleted successfully" });
  } catch (error) {
    next(error);
  }
}

export async function getStats(req, res, next) {
  try {
    const userId = req.user._id;
    const sessions = await StudySession.find({ userId }).sort({
      completedAt: -1,
    });
    const tasks = await Task.find({ userId, status: "completed" });
    const badges = await UserBadge.find({ userId });
    const totalStudyTime = sessions.reduce(
      (sum, session) => sum + Number(session.duration || 0),
      0,
    );

    const today = new Date();
    const weeklyStudyTime = [];

    for (let index = 6; index >= 0; index -= 1) {
      const day = new Date(today);
      day.setDate(today.getDate() - index);
      day.setHours(0, 0, 0, 0);

      const nextDay = new Date(day);
      nextDay.setDate(day.getDate() + 1);

      const total = sessions
        .filter(
          (session) =>
            session.completedAt &&
            session.completedAt >= day &&
            session.completedAt < nextDay,
        )
        .reduce((sum, session) => sum + Number(session.duration || 0), 0);

      weeklyStudyTime.push({
        day: day.toISOString().slice(0, 10),
        minutes: total,
      });
    }

    const recentSessions = sessions.slice(0, 5);
    const totalBadges = await Badge.countDocuments({});

    res.json({
      totalSessions: sessions.length,
      totalStudyTime,
      totalTasksCompleted: tasks.length,
      totalBadges: badges.length,
      weeklyStudyTime,
      recentSessions,
      totalBadgesMasterList: totalBadges,
    });
  } catch (error) {
    next(error);
  }
}
