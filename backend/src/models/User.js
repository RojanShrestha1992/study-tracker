import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'

// User schema for auth and core gamification data.
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters long'],
      select: false,
    },
    avatar: {
      type: String,
      default: 'avatar1',
    },
    totalXP: {
      type: Number,
      default: 0,
    },
    totalStudyMinutes: {
      type: Number,
      default: 0,
    },
    level: {
      type: Number,
      default: 1,
    },
    currentStreak: {
      type: Number,
      default: 0,
    },
    longestStreak: {
      type: Number,
      default: 0,
    },
    lastStudyDate: {
      type: Date,
      default: null,
    },
    hasCompletedOnboarding: {
      type: Boolean,
      default: false,
      index: true,
    },
    settings: {
      workDuration: {
        type: Number,
        default: 25,
      },
      shortBreak: {
        type: Number,
        default: 5,
      },
      longBreak: {
        type: Number,
        default: 15,
      },
      focusDuration: {
        type: Number,
        min: 1,
        max: 180,
      },
      shortBreakDuration: {
        type: Number,
        min: 1,
        max: 60,
      },
      longBreakDuration: {
        type: Number,
        min: 1,
        max: 120,
      },
      sessionsBeforeLongBreak: {
        type: Number,
        default: 4,
        min: 2,
        max: 12,
      },
      soundEnabled: {
        type: Boolean,
        default: true,
      },
      soundVolume: {
        type: Number,
        min: 0,
        max: 1,
      },
      soundTheme: {
        type: String,
        enum: ["zen-bell", "digital-chime", "soft-wood"],
      },
      autoStartBreaks: {
        type: Boolean,
      },
      autoStartFocus: {
        type: Boolean,
      },
      dailyGoalHours: {
        type: Number,
        min: 0.5,
        max: 24,
      },
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
)

// Hash the password before storing it in MongoDB.
userSchema.pre('save', async function (next) {
  // Skip re-hashing when updating fields other than password.
  if (!this.isModified('password')) {
    return next()
  }
 
  // Salt + hash protects stored credentials if database is exposed.
  const salt = await bcrypt.genSalt(10)
  this.password = await bcrypt.hash(this.password, salt)
  next()
})

const User = mongoose.model('User', userSchema)

export default User