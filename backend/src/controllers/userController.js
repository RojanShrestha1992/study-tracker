import crypto from "crypto";
import User from "../models/User.js";
import Subject from "../models/Subject.js";
import Chapter from "../models/Chapter.js";
import StudySession from "../models/StudySession.js";
import Task from "../models/Task.js";
import UserBadge from "../models/UserBadge.js";
import Badge from "../models/Badge.js";
import { calculateLevel } from "../utils/xpUtils.js";

const SOUND_THEMES = new Set(["zen-bell", "digital-chime", "soft-wood"]);

const SETTINGS_DEFAULTS = {
  focusDuration: 25,
  shortBreakDuration: 5,
  longBreakDuration: 15,
  sessionsBeforeLongBreak: 4,
  soundEnabled: true,
  soundVolume: 0.8,
  soundTheme: "zen-bell",
  autoStartBreaks: false,
  autoStartFocus: false,
  dailyGoalHours: 4,
};

const SETTINGS_LIMITS = {
  focusDuration: [1, 180],
  shortBreakDuration: [1, 60],
  longBreakDuration: [1, 120],
  sessionsBeforeLongBreak: [2, 12],
  soundVolume: [0, 1],
  dailyGoalHours: [0.5, 24],
};

const LEGACY_SETTINGS_KEYS = {
  focusDuration: "workDuration",
  shortBreakDuration: "shortBreak",
  longBreakDuration: "longBreak",
};

function clampNumber(value, fallback, [min, max]) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, number));
}

function toBoolean(value, fallback = false) {
  if (value === undefined) return fallback;
  if (typeof value === "string") return value === "true";
  return Boolean(value);
}

function normalizeSettings(rawSettings = {}) {
  return {
    focusDuration: Math.round(
      clampNumber(
        rawSettings.focusDuration ?? rawSettings.workDuration,
        SETTINGS_DEFAULTS.focusDuration,
        SETTINGS_LIMITS.focusDuration,
      ),
    ),
    shortBreakDuration: Math.round(
      clampNumber(
        rawSettings.shortBreakDuration ?? rawSettings.shortBreak,
        SETTINGS_DEFAULTS.shortBreakDuration,
        SETTINGS_LIMITS.shortBreakDuration,
      ),
    ),
    longBreakDuration: Math.round(
      clampNumber(
        rawSettings.longBreakDuration ?? rawSettings.longBreak,
        SETTINGS_DEFAULTS.longBreakDuration,
        SETTINGS_LIMITS.longBreakDuration,
      ),
    ),
    sessionsBeforeLongBreak: Math.round(
      clampNumber(
        rawSettings.sessionsBeforeLongBreak,
        SETTINGS_DEFAULTS.sessionsBeforeLongBreak,
        SETTINGS_LIMITS.sessionsBeforeLongBreak,
      ),
    ),
    soundEnabled: toBoolean(
      rawSettings.soundEnabled,
      SETTINGS_DEFAULTS.soundEnabled,
    ),
    soundVolume: Number(
      clampNumber(
        rawSettings.soundVolume,
        SETTINGS_DEFAULTS.soundVolume,
        SETTINGS_LIMITS.soundVolume,
      ).toFixed(2),
    ),
    soundTheme: SOUND_THEMES.has(rawSettings.soundTheme)
      ? rawSettings.soundTheme
      : SETTINGS_DEFAULTS.soundTheme,
    autoStartBreaks: toBoolean(
      rawSettings.autoStartBreaks,
      SETTINGS_DEFAULTS.autoStartBreaks,
    ),
    autoStartFocus: toBoolean(
      rawSettings.autoStartFocus,
      SETTINGS_DEFAULTS.autoStartFocus,
    ),
    dailyGoalHours: Number(
      clampNumber(
        rawSettings.dailyGoalHours,
        SETTINGS_DEFAULTS.dailyGoalHours,
        SETTINGS_LIMITS.dailyGoalHours,
      ).toFixed(1),
    ),
  };
}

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

export async function getUserSettings(req, res, next) {
  try {
    const user = await User.findById(req.user._id).select("settings");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json(normalizeSettings(user.settings));
  } catch (error) {
    next(error);
  }
}

export async function updateSettings(req, res, next) {
  try {
    const body =
      req.body?.settings && typeof req.body.settings === "object"
        ? req.body.settings
        : req.body || {};
    const normalizedInput = { ...body };

    Object.entries(LEGACY_SETTINGS_KEYS).forEach(([key, legacyKey]) => {
      if (normalizedInput[key] === undefined && body[legacyKey] !== undefined) {
        normalizedInput[key] = body[legacyKey];
      }
    });

    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const merged = { ...user.toObject().settings, ...normalizedInput };
    const normalized = normalizeSettings(merged);

    Object.keys(SETTINGS_DEFAULTS).forEach((key) => {
      if (normalizedInput[key] !== undefined) {
        user.settings[key] = normalized[key];
      }
    });

    Object.entries(LEGACY_SETTINGS_KEYS).forEach(([key, legacyKey]) => {
      if (normalizedInput[key] !== undefined) {
        user.settings[legacyKey] = normalized[key];
      }
    });

    await user.save();

    res.json(normalizeSettings(user.settings));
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
