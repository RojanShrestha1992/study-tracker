import { isValidObjectId } from 'mongoose'
import Subject from '../models/Subject.js'
import Chapter from '../models/Chapter.js'
import StudySession from '../models/StudySession.js'
import Task from '../models/Task.js'

function buildSessionMinutes(sessions) {
  const map = new Map()

  for (const session of sessions) {
    const key = String(session.subjectId)
    map.set(key, (map.get(key) || 0) + Number(session.duration || 0))
  }

  return map
}

function buildChapterStats(chapters) {
  const map = new Map()

  for (const chapter of chapters) {
    const key = String(chapter.subjectId)
    const current = map.get(key) || { totalChapters: 0, completedChapters: 0 }
    current.totalChapters += 1
    if (chapter.status === 'completed') current.completedChapters += 1
    map.set(key, current)
  }

  return map
}

function presentSubject(subject, sessionMinutes, chapterStats) {
  const key = String(subject._id)
  const minutes = sessionMinutes.get(key) || 0
  const stats = chapterStats.get(key) || {
    totalChapters: 0,
    completedChapters: 0,
  }
  const progressPercent =
    stats.totalChapters > 0
      ? Math.round((stats.completedChapters / stats.totalChapters) * 100)
      : 0

  return {
    ...subject,
    totalFocusMinutes: minutes,
    totalTimeStudied: minutes,
    totalChapters: stats.totalChapters,
    completedChapters: stats.completedChapters,
    progressPercent,
  }
}

async function loadSubjectRelations(userId, subjectIds) {
  const [chapters, sessions] = await Promise.all([
    Chapter.find({
      userId,
      subjectId: { $in: subjectIds },
    })
      .select('subjectId status')
      .lean(),
    StudySession.find({
      userId,
      subjectId: { $in: subjectIds },
    })
      .select('subjectId duration')
      .lean(),
  ])

  return {
    sessionMinutes: buildSessionMinutes(sessions),
    chapterStats: buildChapterStats(chapters),
  }
}

export async function getSubjects(req, res, next) {
  try {
    const subjects = await Subject.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .lean()

    if (subjects.length === 0) {
      return res.json({ success: true, subjects: [] })
    }

    const { sessionMinutes, chapterStats } = await loadSubjectRelations(
      req.user._id,
      subjects.map((subject) => subject._id),
    )

    res.json({
      success: true,
      subjects: subjects.map((subject) =>
        presentSubject(subject, sessionMinutes, chapterStats),
      ),
    })
  } catch (error) {
    next(error)
  }
}

export async function getSubject(req, res, next) {
  try {
    const { id } = req.params

    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid subject id' })
    }

    const subject = await Subject.findOne({
      _id: id,
      userId: req.user._id,
    }).lean()

    if (!subject) {
      return res.status(404).json({ message: 'Subject not found' })
    }

    const { sessionMinutes, chapterStats } = await loadSubjectRelations(
      req.user._id,
      [subject._id],
    )

    res.json({
      success: true,
      subject: presentSubject(subject, sessionMinutes, chapterStats),
    })
  } catch (error) {
    next(error)
  }
}

export async function createSubject(req, res, next) {
  try {
    const { name, color, icon } = req.body

    if (!name) {
      return res.status(400).json({ message: 'Name is required' })
    }

    const subject = await Subject.create({
      userId: req.user._id,
      name: String(name).trim(),
      color: color || '#D97706',
      icon: icon || 'BookOpen',
    })

    res.status(201).json({ subject })
  } catch (error) {
    next(error)
  }
}

export async function updateSubject(req, res, next) {
  try {
    const { id } = req.params
    const { name, color, icon } = req.body

    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid subject id' })
    }

    const subject = await Subject.findOne({ _id: id, userId: req.user._id })
    if (!subject) {
      return res.status(404).json({ message: 'Subject not found' })
    }

    if (name !== undefined) subject.name = String(name).trim()
    if (color !== undefined) subject.color = color
    if (icon !== undefined) subject.icon = icon

    await subject.save()
    res.json({ subject })
  } catch (error) {
    next(error)
  }
}

export async function deleteSubject(req, res, next) {
  try {
    const { id } = req.params

    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid subject id' })
    }

    const subject = await Subject.findOne({ _id: id, userId: req.user._id })

    if (!subject) {
      return res.status(404).json({ message: 'Subject not found' })
    }

    await Promise.all([
      Subject.deleteOne({ _id: id, userId: req.user._id }),
      Chapter.deleteMany({ userId: req.user._id, subjectId: id }),
      StudySession.deleteMany({ userId: req.user._id, subjectId: id }),
      Task.deleteMany({ userId: req.user._id, subjectId: id }),
    ])

    res.json({ message: 'Subject deleted' })
  } catch (error) {
    next(error)
  }
}
