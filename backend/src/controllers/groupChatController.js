import { isValidObjectId } from 'mongoose'
import GroupMessage from '../models/GroupMessage.js'
import StudyGroup from '../models/StudyGroup.js'

function reactionUserIdOf(reaction) {
  return reaction?.user?._id || reaction?.user?.id || reaction?.user
}

function normalizeMessage(message) {
  const object =
    message && typeof message.toObject === 'function'
      ? message.toObject()
      : { ...message }
  const rawSender = object.senderId
  const sender =
    rawSender && typeof rawSender === 'object'
      ? { ...rawSender }
      : { _id: rawSender }

  sender.username = sender.username || sender.name || 'Member'
  sender.currentLevel = sender.currentLevel || sender.level || 1
  object.senderId = sender
  object.text = object.text || object.content || ''
  object.content = object.text

  if (!object.file && Array.isArray(object.attachments) && object.attachments.length) {
    const attachment = object.attachments[0]
    object.file = {
      url: attachment.url,
      originalName: attachment.title,
      fileType: attachment.resourceType === 'pdf' ? 'pdf' : 'document',
      fileSize: null,
    }
  }

  object.reactions = Array.isArray(object.reactions)
    ? object.reactions.map((reaction) => ({
        user: String(reactionUserIdOf(reaction)),
        createdAt: reaction.createdAt,
      }))
    : []

  return object
}

async function findMemberGroup(groupId, userId) {
  if (!isValidObjectId(groupId)) return null
  return StudyGroup.findOne({ _id: groupId, 'members.user': userId })
}

export async function getGroupMessages(req, res, next) {
  try {
    const { groupId } = req.params
    const group = await findMemberGroup(groupId, req.user._id)
    if (!group) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this group chat',
      })
    }

    const query = GroupMessage.find({ groupId: group._id }).sort({ createdAt: 1 })
    const requestedLimit = Number.parseInt(req.query.limit, 10)
    if (Number.isFinite(requestedLimit) && requestedLimit > 0) {
      query.limit(Math.min(requestedLimit, 1000))
    }

    const messages = await query
      .populate('senderId', 'name avatar level totalXP')
      .lean()

    return res.json({
      success: true,
      count: messages.length,
      messages: messages.map(normalizeMessage),
    })
  } catch (error) {
    next(error)
  }
}

export async function sendGroupMessage(req, res, next) {
  try {
    const { groupId } = req.params
    const group = await findMemberGroup(groupId, req.user._id)
    if (!group) {
      return res.status(403).json({
        success: false,
        message: 'You are not a member of this group',
      })
    }

    const text = String(req.body.text || '').trim().slice(0, 2000)
    if (!text && !req.file) {
      return res.status(400).json({
        success: false,
        message: 'Message text or file attachment is required',
      })
    }

    let fileData = null
    if (req.file) {
      const mime = req.file.mimetype
      let detectedType = 'document'
      if (mime.startsWith('image/')) detectedType = 'image'
      else if (mime === 'application/pdf') detectedType = 'pdf'

      fileData = {
        url: `/uploads/chat/${req.file.filename}`,
        originalName: req.file.originalname,
        fileType: detectedType,
        fileSize: req.file.size,
      }
    }

    const message = await GroupMessage.create({
      groupId: group._id,
      senderId: req.user._id,
      text,
      content: text,
      file: fileData,
      attachments: [],
      reactions: [],
    })
    await message.populate('senderId', 'name avatar level totalXP')

    const payload = normalizeMessage(message)
    req.io?.to(`group_${group._id}`).emit('new_message', payload)

    return res.status(201).json({ success: true, message: payload })
  } catch (error) {
    next(error)
  }
}

export async function toggleMessageReaction(req, res, next) {
  try {
    const { groupId, messageId } = req.params
    const group = await findMemberGroup(groupId, req.user._id)
    if (!group) {
      return res.status(403).json({
        success: false,
        message: 'You are not a member of this group',
      })
    }
    if (!isValidObjectId(messageId)) {
      return res.status(400).json({ success: false, message: 'Invalid message id' })
    }

    const message = await GroupMessage.findOne({
      _id: messageId,
      groupId: group._id,
    })
    if (!message) {
      return res.status(404).json({ success: false, message: 'Message not found' })
    }

    const userId = String(req.user._id)
    const existingIndex = message.reactions.findIndex(
      (reaction) => String(reactionUserIdOf(reaction)) === userId,
    )

    if (existingIndex >= 0) {
      message.reactions.splice(existingIndex, 1)
    } else {
      message.reactions.push({ user: req.user._id })
    }

    await message.save()

    const reactions = message.reactions.map((reaction) => ({
      user: String(reactionUserIdOf(reaction)),
      createdAt: reaction.createdAt,
    }))

    req.io?.to(`group_${group._id}`).emit('message_reaction_updated', {
      groupId: String(group._id),
      messageId: String(message._id),
      reactions,
    })

    return res.json({ success: true, reactions })
  } catch (error) {
    next(error)
  }
}
