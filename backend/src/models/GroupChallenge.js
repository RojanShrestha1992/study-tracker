import mongoose from 'mongoose'

const contributorSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Contributor user is required'],
    },
    minutesContributed: {
      type: Number,
      default: 0,
      min: [0, 'Contributed minutes cannot be negative'],
    },
  },
  { _id: false },
)

const groupChallengeSchema = new mongoose.Schema(
  {
    groupId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'StudyGroup',
      required: [true, 'Group is required'],
    },
    title: {
      type: String,
      required: [true, 'Challenge title is required'],
      trim: true,
      maxlength: [100, 'Challenge title cannot exceed 100 characters'],
    },
    targetHours: {
      type: Number,
      required: [true, 'Target hours are required'],
      min: [1, 'Target hours must be at least 1'],
    },
    currentMinutes: {
      type: Number,
      default: 0,
      min: [0, 'Current minutes cannot be negative'],
    },
    startDate: {
      type: Date,
      default: Date.now,
    },
    endDate: {
      type: Date,
      required: [true, 'End date is required'],
    },
    rewardXP: {
      type: Number,
      default: 500,
      min: [0, 'Reward XP cannot be negative'],
    },
    contributors: {
      type: [contributorSchema],
      default: [],
    },
    rewardClaimedUsers: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: 'User',
      default: [],
    },
    isCompleted: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
)

groupChallengeSchema.index({ groupId: 1, isCompleted: 1 })

const GroupChallenge = mongoose.model('GroupChallenge', groupChallengeSchema)

export default GroupChallenge
