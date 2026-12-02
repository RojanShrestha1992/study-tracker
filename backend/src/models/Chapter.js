import mongoose from 'mongoose'
import Unit from './Unit.js'

const CHAPTER_STATUSES = ['not_started', 'in_progress', 'completed']

function normalizeStatus(status) {
  if (status === 'pending') return 'not_started'
  if (status === 'ongoing') return 'in_progress'
  if (CHAPTER_STATUSES.includes(status)) return status
  return 'not_started'
}

const chapterSchema = new mongoose.Schema(
  {
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: [true, 'subjectId is required'],
      index: true,
    },
    unitId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Unit',
      required: [true, 'unitId is required'],
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'userId is required'],
      index: true,
    },
    chapterNumber: {
      type: Number,
      required: [true, 'Chapter number is required'],
      min: [1, 'Chapter number must be at least 1'],
    },
    title: {
      type: String,
      required: [true, 'Chapter title is required'],
      trim: true,
      maxlength: [150, 'Chapter title cannot exceed 150 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
      default: '',
    },
    estimatedHours: {
      type: Number,
      required: [true, 'Estimated hours are required'],
      default: 1,
      min: [0.25, 'Estimated hours must be at least 0.25'],
    },
    status: {
      type: String,
      enum: CHAPTER_STATUSES,
      default: 'not_started',
      index: true,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    order: {
      type: Number,
      default: 0,
    },
    isCurrent: {
      type: Boolean,
      default: false,
    },
    xpAwarded: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
)

chapterSchema.pre('validate', async function (next) {
  try {
    this.status = normalizeStatus(this.status)

    if (!this.unitId && this.subjectId && this.userId) {
      let unit = await Unit.findOne({
        userId: this.userId,
        subjectId: this.subjectId,
        unitNumber: 1,
      })

      if (!unit) {
        unit = await Unit.create({
          userId: this.userId,
          subjectId: this.subjectId,
          unitNumber: 1,
          title: 'General',
          description: '',
          order: 1,
        })
      }

      this.unitId = unit._id
    }

    next()
  } catch (error) {
    next(error)
  }
})

chapterSchema.index({ userId: 1, subjectId: 1 })
chapterSchema.index({ unitId: 1, chapterNumber: 1 }, { unique: true })

const Chapter = mongoose.model('Chapter', chapterSchema)

export default Chapter
