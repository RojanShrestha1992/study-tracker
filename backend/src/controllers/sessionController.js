import { isValidObjectId } from 'mongoose'
import StudySession from '../models/StudySession.js'
import Subject from '../models/Subject.js'
import Chapter from '../models/Chapter.js'
import Task from '../models/Task.js'
import User from '../models/User.js'
import { calculateLevel } from '../utils/xpUtils.js'
import { applySessionToGroups } from '../utils/groupProgressUtils.js'

const MODES = ['pomodoro', 'short_break', 'long_break']
const MIN_XP_SECONDS = 60
const XP_PER_MINUTE = 10
const DAILY_BONUS_XP = 50
const CHAPTER_BONUS_XP = 100
const DAY_IN_MS = 24 * 60 * 60 * 1000

function toUTCDayStart(value) {
  const date = new Date(value)
  return Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
  )
}

function isValidOptionalId(value) {
  return !value || isValidObjectId(value)
}

export async function completeSession(req, res, next) {
  try {
    const {
      subjectId = null,
      chapterId = null,
      taskId = null,
      mode = 'pomodoro',
      plannedDurationMinutes,
      actualElapsedSeconds,
      pauseCount = 0,
      markChapterCompleted = false,
      startedAt,
    } = req.body

    const elapsedSeconds = Number(actualElapsedSeconds)
    const plannedMinutes = Number(plannedDurationMinutes)
    const pauses = Number(pauseCount)

    if (!Number.isFinite(elapsedSeconds) || elapsedSeconds < 0) {
      return res
        .status(400)
        .json({ message: 'actualElapsedSeconds must be a non-negative number' })
    }
    if (!Number.isFinite(plannedMinutes) || plannedMinutes <= 0) {
      return res
        .status(400)
        .json({ message: 'plannedDurationMinutes must be greater than 0' })
    }
    if (!Number.isInteger(pauses) || pauses < 0) {
      return res.status(400).json({ message: 'pauseCount must be a non-negative integer' })
    }
    if (!MODES.includes(mode)) {
      return res.status(400).json({ message: 'Invalid session mode' })
    }
    if (!startedAt || Number.isNaN(new Date(startedAt).getTime())) {
      return res.status(400).json({ message: 'startedAt must be a valid date' })
    }
    if (
      !isValidOptionalId(subjectId) ||
      !isValidOptionalId(chapterId) ||
      !isValidOptionalId(taskId)
    ) {
      return res.status(400).json({ message: 'Invalid subject, chapter, or task id' })
    }

    if (elapsedSeconds < MIN_XP_SECONDS) {
      return res.json({
        success: true,
        xpEarned: 0,
        baseXP: 0,
        dailyBonus: 0,
        chapterBonusXp: 0,
        message: 'Session too short to earn XP (minimum 1 minute required).',
      })
    }

    const user = await User.findById(req.user._id)
    if (!user) {
      return res.status(404).json({ message: 'User not found' })
    }

    if (subjectId) {
      const subject = await Subject.findOne({
        _id: subjectId,
        userId: req.user._id,
      })
      if (!subject) {
        return res.status(404).json({ message: 'Subject not found' })
      }
    }

    if (taskId) {
      const task = await Task.findOne({ _id: taskId, userId: req.user._id })
      if (!task) {
        return res.status(404).json({ message: 'Task not found' })
      }
    }

    let chapter = null
    if (chapterId) {
      chapter = await Chapter.findOne({ _id: chapterId, userId: req.user._id })
      if (!chapter) {
        return res.status(404).json({ message: 'Chapter not found' })
      }
      if (subjectId && String(chapter.subjectId) !== String(subjectId)) {
        return res
          .status(400)
          .json({ message: 'Chapter does not belong to the selected subject' })
      }
    }

    const now = new Date()
    let chapterBonusXp = 0
    let chapterWasClaimed = false

    if (markChapterCompleted && chapterId) {
      const previousStatus = chapter.status
      const previousCompletedAt = chapter.completedAt || null
      const claimedChapter = await Chapter.findOneAndUpdate(
        { _id: chapterId, userId: req.user._id, xpAwarded: false },
        {
          $set: {
            status: 'completed',
            xpAwarded: true,
            completedAt: now,
          },
        },
        { new: true },
      )

      if (claimedChapter) {
        chapter = claimedChapter
        chapterWasClaimed = true
        chapterBonusXp = CHAPTER_BONUS_XP
      } else {
        await Chapter.updateOne(
          { _id: chapterId, userId: req.user._id },
          { $set: { status: 'completed', completedAt: now } },
        )
      }

      if (chapterWasClaimed) {
        chapter.status = previousStatus
        chapter.completedAt = previousCompletedAt
      }
    }

    const studiedMinutes = Math.floor(elapsedSeconds / 60)
    const baseXP = studiedMinutes * XP_PER_MINUTE
    const dayStart = new Date(toUTCDayStart(now))
    const dayEnd = new Date(dayStart.getTime() + DAY_IN_MS)
    const hasSessionToday = await StudySession.exists({
      userId: req.user._id,
      isCompleted: true,
      $or: [
        { startedAt: { $gte: dayStart, $lt: dayEnd } },
        {
          startedAt: { $exists: false },
          completedAt: { $gte: dayStart, $lt: dayEnd },
        },
      ],
    })
    const dailyBonus = hasSessionToday ? 0 : DAILY_BONUS_XP
    const totalEarnedXP = baseXP + dailyBonus

    const previousLevel = user.level || 1
    const newXP = (user.totalXP || 0) + totalEarnedXP + chapterBonusXp
    const levelData = calculateLevel(newXP)

    user.totalXP = newXP
    user.level = levelData.level
    user.totalStudyMinutes = (user.totalStudyMinutes || 0) + studiedMinutes

    const todayUTC = toUTCDayStart(now)
    const yesterdayUTC = todayUTC - DAY_IN_MS
    const lastUTC = user.lastStudyDate
      ? toUTCDayStart(user.lastStudyDate)
      : null

    if (lastUTC === null || lastUTC < yesterdayUTC) {
      user.currentStreak = 1
    } else if (lastUTC === yesterdayUTC) {
      user.currentStreak = (user.currentStreak || 0) + 1
    } else {
      user.currentStreak = user.currentStreak || 1
    }
    user.longestStreak = Math.max(user.longestStreak || 0, user.currentStreak)
    user.lastStudyDate = now

    const session = await StudySession.create({
      userId: req.user._id,
      subjectId: subjectId || null,
      chapterId: chapterId || null,
      taskId: taskId || null,
      mode,
      plannedDurationMinutes: plannedMinutes,
      actualElapsedSeconds: elapsedSeconds,
      pauseCount: pauses,
      xpEarned: totalEarnedXP,
      isCompleted: true,
      startedAt: new Date(startedAt),
      endedAt: now,
      duration: studiedMinutes,
      completedAt: now,
    })

    try {
      await user.save()
    } catch (error) {
      await StudySession.deleteOne({ _id: session._id })
      if (chapterWasClaimed && chapterId) {
        await Chapter.updateOne(
          { _id: chapterId, userId: req.user._id },
          {
            $set: {
              status: chapter.status,
              xpAwarded: false,
              completedAt: chapter.completedAt,
            },
          },
        )
      }
      throw error
    }

    let groupUpdates = {
      groupsUpdated: 0,
      challengeCompleted: false,
      rewardedUsers: [],
    }
    try {
      groupUpdates = await applySessionToGroups({
        userId: req.user._id,
        minutes: studiedMinutes,
        xpEarned: totalEarnedXP,
      })
    } catch {
      groupUpdates = { ...groupUpdates, error: 'Group progress could not be updated' }
    }

    if (req.io && Array.isArray(groupUpdates.groupIds)) {
      for (const groupId of groupUpdates.groupIds) {
        req.io.to(`group_${groupId}`).emit('group_activity', {
          _id: `${session._id}_${groupId}`,
          kind: 'activity',
          groupId,
          username: user.name || 'Member',
          duration: studiedMinutes,
          xp: totalEarnedXP,
          createdAt: now.toISOString(),
        })
      }
    }

    const refreshedUser = await User.findById(req.user._id).select('totalXP level')
    if (refreshedUser) {
      user.totalXP = refreshedUser.totalXP ?? user.totalXP
      user.level = refreshedUser.level ?? user.level
    }
    const finalLevelData = calculateLevel(user.totalXP || 0)

    res.json({
      success: true,
      session,
      xpEarned: totalEarnedXP,
      baseXP,
      dailyBonus,
      chapterBonusXp,
      currentStreak: user.currentStreak,
      totalXP: user.totalXP,
      newLevel: finalLevelData.level,
      levelTitle: finalLevelData.title,
      leveledUp: finalLevelData.level > previousLevel,
      groupUpdates,
    })
  } catch (error) {
    next(error)
  }
}

export async function createSession(req, res, next) {
  const { subjectId, duration } = req.body

  if (!subjectId || !duration) {
    return res.status(400).json({ message: 'subjectId and duration are required' })
  }

  const minutes = Number(duration)
  req.body = {
    ...req.body,
    mode: req.body.mode || 'pomodoro',
    plannedDurationMinutes: minutes,
    actualElapsedSeconds: minutes * 60,
    pauseCount: req.body.pauseCount || 0,
    startedAt:
      req.body.startedAt ||
      new Date(Date.now() - minutes * 60 * 1000).toISOString(),
  }

  return completeSession(req, res, next)
}

export async function getSessions(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1)
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20))
    const skip = (page - 1) * limit

    const sessions = await StudySession.find({ userId: req.user._id })
      .sort({ endedAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('subjectId', 'name')
      .populate('chapterId', 'title chapterNumber')
      .populate('taskId', 'title')

    const total = await StudySession.countDocuments({ userId: req.user._id })

    res.json({ sessions, page, limit, total })
  } catch (error) {
    next(error)
  }
}

export async function getRecentSessions(req, res, next) {
  try {
    const sessions = await StudySession.find({ userId: req.user._id })
      .sort({ endedAt: -1 })
      .limit(10)
      .populate('subjectId', 'name')
      .populate('chapterId', 'title chapterNumber')
      .populate('taskId', 'title')

    res.json({ sessions })
  } catch (error) {
    next(error)
  }
}

function getHeatmapLevel(minutes) {
  if (minutes >= 120) return 4
  if (minutes >= 60) return 3
  if (minutes >= 30) return 2
  if (minutes > 0) return 1
  return 0
}

export async function getStudyHeatmap(req, res, next) {
  try {
    const requestedDays = Number.parseInt(req.query.days, 10)
    const days = Number.isFinite(requestedDays)
      ? Math.min(Math.max(requestedDays, 7), 371)
      : 112

    // Use UTC calendar days so the grid matches the rest of the dashboard's
    // streak/session calculations. Align the first column to Sunday.
    const today = new Date()
    today.setUTCHours(0, 0, 0, 0)

    const rangeStart = new Date(today)
    rangeStart.setUTCDate(rangeStart.getUTCDate() - (days - 1))
    rangeStart.setUTCDate(rangeStart.getUTCDate() - rangeStart.getUTCDay())

    const rangeEnd = new Date(today)
    rangeEnd.setUTCDate(rangeEnd.getUTCDate() + 1)

    const sessions = await StudySession.aggregate([
      {
        $match: {
          userId: req.user._id,
          isCompleted: true,
          completedAt: { $gte: rangeStart, $lt: rangeEnd },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: '$completedAt',
              timezone: 'UTC',
            },
          },
          totalSeconds: { $sum: '$actualElapsedSeconds' },
          sessionCount: { $sum: 1 },
          xpEarned: { $sum: '$xpEarned' },
        },
      },
      { $sort: { _id: 1 } },
    ])

    const sessionMap = new Map()
    for (const entry of sessions) {
      sessionMap.set(entry._id, {
        minutes: Math.round(Number(entry.totalSeconds || 0) / 60),
        sessionCount: Number(entry.sessionCount || 0),
        xpEarned: Number(entry.xpEarned || 0),
      })
    }

    const heatmapDays = []
    let totalActiveDays = 0
    let totalMinutesStudied = 0

    const cursor = new Date(rangeStart)
    while (cursor <= today) {
      const dateStr = cursor.toISOString().slice(0, 10)
      const dayData = sessionMap.get(dateStr) || {
        minutes: 0,
        sessionCount: 0,
        xpEarned: 0,
      }

      const level = getHeatmapLevel(dayData.minutes)
      if (level > 0) totalActiveDays += 1
      totalMinutesStudied += dayData.minutes

      heatmapDays.push({
        date: dateStr,
        dayOfWeek: cursor.getUTCDay(),
        minutes: dayData.minutes,
        count: dayData.sessionCount,
        xp: dayData.xpEarned,
        level,
      })

      cursor.setUTCDate(cursor.getUTCDate() + 1)
    }

    res.json({
      success: true,
      stats: {
        totalMinutesStudied,
        totalHoursStudied: (totalMinutesStudied / 60).toFixed(1),
        totalActiveDays,
      },
      range: {
        start: rangeStart.toISOString().slice(0, 10),
        end: today.toISOString().slice(0, 10),
      },
      days: heatmapDays,
    })
  } catch (error) {
    next(error)
  }
}
