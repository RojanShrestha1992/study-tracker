import mongoose from 'mongoose'

const attachmentSchema = new mongoose.Schema(
  {
    resourceType: {
      type: String,
      enum: ['note', 'link', 'pdf'],
      required: [true, 'Attachment type is required'],
    },
    title: {
      type: String,
      required: [true, 'Attachment title is required'],
      trim: true,
      maxlength: [120, 'Attachment title cannot exceed 120 characters'],
    },
    url: {
      type: String,
      required: [true, 'Attachment url is required'],
      trim: true,
      maxlength: [1000, 'Attachment url cannot exceed 1000 characters'],
    },
  },
  { _id: false },
)

const fileSchema = new mongoose.Schema(
  {
    url: { type: String, default: null, trim: true, maxlength: 1000 },
    originalName: {
      type: String,
      default: null,
      trim: true,
      maxlength: 240,
    },
    fileType: {
      type: String,
      enum: ['image', 'pdf', 'document', null],
      default: null,
    },
    fileSize: { type: Number, default: null, min: 0 },
  },
  { _id: false },
)

const reactionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false },
)

const groupMessageSchema = new mongoose.Schema(
  {
    groupId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'StudyGroup',
      required: [true, 'Group ID is required'],
      index: true,
    },
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Sender ID is required'],
    },
    text: {
      type: String,
      trim: true,
      default: '',
      maxlength: [2000, 'Message cannot exceed 2000 characters'],
    },
    content: {
      type: String,
      trim: true,
      default: '',
      maxlength: [2000, 'Message cannot exceed 2000 characters'],
    },
    file: {
      type: fileSchema,
      default: null,
    },
    attachments: {
      type: [attachmentSchema],
      default: [],
    },
    reactions: {
      type: [reactionSchema],
      default: [],
    },
  },
  { timestamps: true },
)

groupMessageSchema.index({ groupId: 1, createdAt: 1 })

const GroupMessage = mongoose.model('GroupMessage', groupMessageSchema)

export default GroupMessage
