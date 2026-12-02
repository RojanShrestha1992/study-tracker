import mongoose from 'mongoose'

const studySessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'userId is required'],
      index: true,
    },
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      default: null,
      index: true,
    },
    chapterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Chapter',
      default: null,
      index: true,
    },
    taskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
      default: null,
    },
    mode: {
      type: String,
      enum: ['pomodoro', 'short_break', 'long_break'],
      default: 'pomodoro',
    },
    plannedDurationMinutes: {
      type: Number,
      required: [true, 'plannedDurationMinutes is required'],
      min: [0, 'plannedDurationMinutes cannot be negative'],
    },
    actualElapsedSeconds: {
      type: Number,
      required: [true, 'actualElapsedSeconds is required'],
      min: [0, 'actualElapsedSeconds cannot be negative'],
    },
    pauseCount: {
      type: Number,
      default: 0,
      min: [0, 'pauseCount cannot be negative'],
    },
    xpEarned: {
      type: Number,
      default: 0,
      min: [0, 'xpEarned cannot be negative'],
    },
    isCompleted: {
      type: Boolean,
      default: true,
    },
    startedAt: {
      type: Date,
      required: [true, 'startedAt is required'],
      index: true,
    },
    endedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    duration: {
      type: Number,
      required: [true, 'duration is required'],
      min: [0, 'duration cannot be negative'],
    },
    completedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true },
)

const StudySession = mongoose.model('StudySession', studySessionSchema)

export default StudySession
