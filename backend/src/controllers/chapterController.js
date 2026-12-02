import { isValidObjectId } from 'mongoose'
import Chapter from '../models/Chapter.js'
import Subject from '../models/Subject.js'
import { addXP } from '../utils/xpUtils.js'

const LEGACY_STATUSES = ['pending', 'ongoing', 'completed']
const COMPLETION_XP = 100

function toStoredStatus(status) {
  if (status === 'pending' || status === 'not_started') return 'not_started'
  if (status === 'ongoing' || status === 'in_progress') return 'in_progress'
  if (status === 'completed') return 'completed'
  return null
}

function toLegacyStatus(status) {
  if (status === 'not_started') return 'pending'
  if (status === 'in_progress') return 'ongoing'
  return 'completed'
}

function presentChapter(chapter) {
  if (!chapter) return null
  const plain =
    typeof chapter.toObject === 'function' ? chapter.toObject() : chapter
  return { ...plain, status: toLegacyStatus(plain.status) }
}

function calculateStats(chapters) {
  const stats = {
    total: chapters.length,
    completed: 0,
    ongoing: 0,
    pending: 0,
  }

  for (const chapter of chapters) {
    stats[toLegacyStatus(chapter.status)] += 1
  }

  return stats
}

function validateChapterInput(body, requireAll = false) {
  const errors = []
  const value = {}

  if (requireAll || body.chapterNumber !== undefined) {
    const chapterNumber = Number(body.chapterNumber)
    if (!Number.isInteger(chapterNumber) || chapterNumber < 1) {
      errors.push('Chapter number must be a positive integer')
    } else {
      value.chapterNumber = chapterNumber
    }
  }

  if (requireAll || body.title !== undefined) {
    const title = typeof body.title === 'string' ? body.title.trim() : ''
    if (!title) {
      errors.push('Chapter title is required')
    } else if (title.length > 150) {
      errors.push('Chapter title cannot exceed 150 characters')
    } else {
      value.title = title
    }
  }

  if (requireAll || body.description !== undefined) {
    const description = body.description === undefined ? '' : body.description
    if (typeof description !== 'string') {
      errors.push('Description must be text')
    } else if (description.trim().length > 500) {
      errors.push('Description cannot exceed 500 characters')
    } else {
      value.description = description.trim()
    }
  }

  return { errors, value }
}

function isDuplicateChapterNumber(error) {
  return error?.code === 11000
}

export async function getChaptersBySubject(req, res, next) {
  try {
    const { subjectId } = req.params

    if (!isValidObjectId(subjectId)) {
      return res.status(400).json({ message: 'Invalid subject id' })
    }

    const subject = await Subject.findOne({
      _id: subjectId,
      userId: req.user._id,
    })
    if (!subject) {
      return res.status(404).json({ message: 'Subject not found' })
    }

    const chapters = await Chapter.find({
      userId: req.user._id,
      subjectId,
    }).sort({ chapterNumber: 1 })

    const payload = chapters.map(presentChapter)
    const stats = calculateStats(chapters)
    res.json({ chapters: payload, stats, ...stats })
  } catch (error) {
    next(error)
  }
}

export async function createChapter(req, res, next) {
  try {
    const { subjectId } = req.body

    if (!isValidObjectId(subjectId)) {
      return res.status(400).json({ message: 'Invalid subject id' })
    }

    const subject = await Subject.findOne({
      _id: subjectId,
      userId: req.user._id,
    })
    if (!subject) {
      return res.status(404).json({ message: 'Subject not found' })
    }

    const { errors, value } = validateChapterInput(req.body, true)
    if (errors.length > 0) {
      return res.status(400).json({ message: errors[0], errors })
    }

    const duplicate = await Chapter.exists({
      userId: req.user._id,
      subjectId,
      chapterNumber: value.chapterNumber,
    })
    if (duplicate) {
      return res.status(400).json({
        message: 'A chapter with this number already exists for this subject',
      })
    }

    try {
      const chapter = await Chapter.create({
        userId: req.user._id,
        subjectId,
        ...value,
      })
      return res.status(201).json({ chapter: presentChapter(chapter) })
    } catch (error) {
      if (isDuplicateChapterNumber(error)) {
        return res.status(400).json({
          message: 'A chapter with this number already exists for this subject',
        })
      }
      throw error
    }
  } catch (error) {
    next(error)
  }
}

export async function updateChapter(req, res, next) {
  try {
    const { id } = req.params

    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid chapter id' })
    }

    const chapter = await Chapter.findOne({ _id: id, userId: req.user._id })
    if (!chapter) {
      return res.status(404).json({ message: 'Chapter not found' })
    }

    const { errors, value } = validateChapterInput(req.body)
    if (errors.length > 0) {
      return res.status(400).json({ message: errors[0], errors })
    }
    if (Object.keys(value).length === 0) {
      return res.status(400).json({ message: 'No chapter fields to update' })
    }

    if (
      value.chapterNumber !== undefined &&
      value.chapterNumber !== chapter.chapterNumber
    ) {
      const duplicate = await Chapter.exists({
        userId: req.user._id,
        subjectId: chapter.subjectId,
        chapterNumber: value.chapterNumber,
        _id: { $ne: chapter._id },
      })
      if (duplicate) {
        return res.status(400).json({
          message: 'A chapter with this number already exists for this subject',
        })
      }
    }

    Object.assign(chapter, value)

    try {
      await chapter.save()
    } catch (error) {
      if (isDuplicateChapterNumber(error)) {
        return res.status(400).json({
          message: 'A chapter with this number already exists for this subject',
        })
      }
      throw error
    }

    res.json({ chapter: presentChapter(chapter) })
  } catch (error) {
    next(error)
  }
}

export async function updateChapterStatus(req, res, next) {
  try {
    const { id } = req.params
    const storedStatus = toStoredStatus(req.body.status)

    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid chapter id' })
    }
    if (!storedStatus) {
      return res.status(400).json({ message: 'Invalid chapter status' })
    }

    let chapter = await Chapter.findOne({ _id: id, userId: req.user._id })
    if (!chapter) {
      return res.status(404).json({ message: 'Chapter not found' })
    }

    const previousStatus = chapter.status
    const previousCompletedAt = chapter.completedAt || null
    const now = new Date()
    let earnedXp = 0
    let xpResult = null

    if (storedStatus === 'completed' && !chapter.xpAwarded) {
      const claimedChapter = await Chapter.findOneAndUpdate(
        { _id: id, userId: req.user._id, xpAwarded: false },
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
        earnedXp = COMPLETION_XP

        try {
          xpResult = await addXP(req.user._id, COMPLETION_XP)
        } catch (error) {
          await Chapter.updateOne(
            { _id: id, userId: req.user._id, xpAwarded: true },
            {
              $set: {
                status: previousStatus,
                xpAwarded: false,
                completedAt: previousCompletedAt,
              },
            },
          )
          throw error
        }
      } else {
        chapter = await Chapter.findOne({ _id: id, userId: req.user._id })
        if (!chapter) {
          return res.status(404).json({ message: 'Chapter not found' })
        }
        chapter.status = 'completed'
        chapter.completedAt = now
        await chapter.save()
      }
    } else {
      chapter.status = storedStatus
      if (storedStatus === 'completed') {
        chapter.completedAt = now
      } else if (previousStatus === 'completed') {
        chapter.completedAt = null
      }
      await chapter.save()
    }

    res.json({
      chapter: presentChapter(chapter),
      earnedXp,
      ...(xpResult
        ? {
            newXP: xpResult.newXP,
            newLevel: xpResult.newLevel,
            leveledUp: xpResult.leveledUp,
          }
        : {}),
    })
  } catch (error) {
    next(error)
  }
}

export async function setCurrentChapter(req, res, next) {
  try {
    const { id } = req.params

    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid chapter id' })
    }

    const chapter = await Chapter.findOne({ _id: id, userId: req.user._id })
    if (!chapter) {
      return res.status(404).json({ message: 'Chapter not found' })
    }

    await Chapter.updateMany(
      {
        userId: req.user._id,
        subjectId: chapter.subjectId,
        _id: { $ne: chapter._id },
      },
      { $set: { isCurrent: false } },
    )

    chapter.isCurrent = true
    if (chapter.status === 'not_started') {
      chapter.status = 'in_progress'
    }
    await chapter.save()

    res.json({ chapter: presentChapter(chapter) })
  } catch (error) {
    next(error)
  }
}

export async function deleteChapter(req, res, next) {
  try {
    const { id } = req.params

    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid chapter id' })
    }

    const chapter = await Chapter.findOneAndDelete({
      _id: id,
      userId: req.user._id,
    })
    if (!chapter) {
      return res.status(404).json({ message: 'Chapter not found' })
    }

    res.json({ message: 'Chapter deleted', chapter: presentChapter(chapter) })
  } catch (error) {
    next(error)
  }
}
