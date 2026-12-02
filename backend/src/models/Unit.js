import mongoose from 'mongoose'

const unitSchema = new mongoose.Schema(
  {
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: [true, 'subjectId is required'],
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'userId is required'],
      index: true,
    },
    unitNumber: {
      type: Number,
      required: [true, 'Unit number is required'],
      min: [1, 'Unit number must be at least 1'],
    },
    title: {
      type: String,
      required: [true, 'Unit title is required'],
      trim: true,
      maxlength: [150, 'Unit title cannot exceed 150 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    order: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true },
)

unitSchema.index({ userId: 1, subjectId: 1, unitNumber: 1 }, { unique: true })

const Unit = mongoose.model('Unit', unitSchema)

export default Unit
