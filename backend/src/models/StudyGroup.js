import mongoose from 'mongoose'

const memberSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Member user is required'],
    },
    role: {
      type: String,
      enum: ['owner', 'admin', 'member'],
      default: 'member',
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
    weeklyStudyMinutes: {
      type: Number,
      default: 0,
      min: [0, 'Weekly study minutes cannot be negative'],
    },
    totalContributedXP: {
      type: Number,
      default: 0,
      min: [0, 'Contributed XP cannot be negative'],
    },
  },
  { _id: false },
)

const studyGroupSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Group name is required'],
      trim: true,
      maxlength: [80, 'Group name cannot exceed 80 characters'],
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: [300, 'Description cannot exceed 300 characters'],
    },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Owner is required'],
    },
    inviteCode: {
      type: String,
      required: [true, 'Invite code is required'],
      uppercase: true,
      trim: true,
      match: [/^[A-F0-9]{6}$/, 'Invite code must be 6 characters'],
    },
    members: {
      type: [memberSchema],
      default: [],
    },
    activeChallengeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'GroupChallenge',
      default: null,
    },
    totalGroupXP: {
      type: Number,
      default: 0,
      min: [0, 'Group XP cannot be negative'],
    },
    weekStart: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
)

studyGroupSchema.index({ 'members.user': 1 })
studyGroupSchema.index({ ownerId: 1 })
studyGroupSchema.index({ inviteCode: 1 }, { unique: true })

const StudyGroup = mongoose.model('StudyGroup', studyGroupSchema)

export default StudyGroup
