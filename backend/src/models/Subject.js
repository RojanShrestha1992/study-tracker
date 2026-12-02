import mongoose from 'mongoose'

const subjectSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'userId is required'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Subject name is required'],
      trim: true,
      maxlength: [100, 'Subject name cannot exceed 100 characters'],
    },
    color: {
      type: String,
      default: '#D97706',
      trim: true,
    },
    icon: {
      type: String,
      default: 'BookOpen',
      trim: true,
    },
    totalFocusMinutes: {
      type: Number,
      default: 0,
      min: [0, 'Total focus minutes cannot be negative'],
    },
  },
  { timestamps: true },
)

const Subject = mongoose.model('Subject', subjectSchema)

export default Subject
