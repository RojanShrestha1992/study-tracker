import mongoose from 'mongoose'

const subjectSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'userId is required'],
    },
    name: {
      type: String,
      required: [true, 'Subject name is required'],
      trim: true,
    },
    code: {
      type: String,
      trim: true,
      default: '',
    },
    examDate: {
      type: Date,
      default: null,
    },
    totalEstimatedHours: {
      type: Number,
      default: 0,
      min: [0, 'Total estimated hours cannot be negative'],
    },
    color: {
      type: String,
      required: [true, 'Subject color is required'],
      trim: true,
    },
    icon: {
      type: String,
      required: [true, 'Subject icon is required'],
      trim: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: false,
  }
)

const Subject = mongoose.model('Subject', subjectSchema)

export default Subject
