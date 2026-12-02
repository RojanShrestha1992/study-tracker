import crypto from 'crypto'
import { isValidObjectId } from 'mongoose'
import StudyGroup from '../models/StudyGroup.js'
import GroupChallenge from '../models/GroupChallenge.js'
import GroupMessage from '../models/GroupMessage.js'
import User from '../models/User.js'
import { getWeekStart, resetWeeklyMinutesIfNeeded } from '../utils/weekUtils.js'
import { rewardChallengeContributors } from '../utils/groupProgressUtils.js'

function isSameId(first, second) {
  return String(first) === String(second)
}

function memberUserId(member) {
  return member?.user?._id ? String(member.user._id) : String(member?.user)
}

function cleanText(value, maxLength) {
  return String(value || '').trim().slice(0, maxLength)
}

function isValidId(id) {
  return isValidObjectId(id)
}

function getMember(group, userId) {
  return group.members.find((member) => isSameId(memberUserId(member), userId))
}

function isMember(group, userId) {
  return Boolean(getMember(group, userId))
}

function canManageChallenge(group, userId) {
  const role = getMember(group, userId)?.role
  return role === 'owner' || role === 'admin'
}

async function populateGroup(group) {
  await group.populate('ownerId', 'name avatar level totalXP')
  await group.populate('members.user', 'name avatar level totalXP')
  await group.populate({
    path: 'activeChallengeId',
    populate: {
      path: 'contributors.user',
      select: 'name avatar level totalXP',
    },
  })
  return group
}

async function generateInviteCode() {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const code = crypto.randomBytes(3).toString('hex').toUpperCase()
    const existing = await StudyGroup.exists({ inviteCode: code })
    if (!existing) {
      return code
    }
  }
  throw new Error('Unable to generate a unique invite code')
}

function normalizeAttachmentUrl(resourceType, value) {
  const raw = String(value || '').trim()
  if (!raw) {
    return null
  }
  if (resourceType === 'note') {
    return raw.slice(0, 1000)
  }

  const candidate = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`
  try {
    const parsed = new URL(candidate)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null
    }
    return parsed.toString()
  } catch {
    return null
  }
}

function sanitizeAttachments(value) {
  if (!Array.isArray(value)) {
    return []
  }

  return value
    .slice(0, 5)
    .map((attachment) => {
      const resourceType = attachment?.resourceType
      if (!['note', 'link', 'pdf'].includes(resourceType)) {
        return null
      }
      const title = cleanText(attachment?.title, 120)
      const url = normalizeAttachmentUrl(resourceType, attachment?.url)
      if (!title || !url) {
        return null
      }
      return { resourceType, title, url }
    })
    .filter(Boolean)
}

async function findMemberGroup(groupId, userId) {
  if (!isValidId(groupId)) {
    return null
  }
  return StudyGroup.findOne({ _id: groupId, 'members.user': userId })
}

export async function createGroup(req, res, next) {
  try {
    const name = cleanText(req.body.name, 80)
    const description = cleanText(req.body.description, 300)

    if (!name) {
      return res.status(400).json({ message: 'Group name is required' })
    }

    const inviteCode = await generateInviteCode()
    const group = await StudyGroup.create({
      name,
      description,
      inviteCode,
      ownerId: req.user._id,
      weekStart: getWeekStart(),
      members: [
        {
          user: req.user._id,
          role: 'owner',
          joinedAt: new Date(),
          weeklyStudyMinutes: 0,
          totalContributedXP: 0,
        },
      ],
    })

    await populateGroup(group)

    return res.status(201).json({ success: true, group })
  } catch (error) {
    next(error)
  }
}

export async function joinGroupByCode(req, res, next) {
  try {
    const inviteCode = String(req.body.inviteCode || '').trim().toUpperCase()
    if (!inviteCode) {
      return res.status(400).json({ message: 'Invite code is required' })
    }

    const group = await StudyGroup.findOne({ inviteCode })
    if (!group) {
      return res.status(404).json({ message: 'Invalid invite code' })
    }
    if (isMember(group, req.user._id)) {
      return res.status(400).json({ message: 'You are already in this group' })
    }

    await resetWeeklyMinutesIfNeeded(group)
    group.members.push({
      user: req.user._id,
      role: 'member',
      joinedAt: new Date(),
      weeklyStudyMinutes: 0,
      totalContributedXP: 0,
    })
    await group.save()
    await populateGroup(group)

    return res.json({ success: true, group })
  } catch (error) {
    next(error)
  }
}

export async function getMyGroups(req, res, next) {
  try {
    const groups = await StudyGroup.find({ 'members.user': req.user._id })
      .select('name description inviteCode ownerId members totalGroupXP activeChallengeId weekStart createdAt updatedAt')
      .sort({ updatedAt: -1 })
      .populate('ownerId', 'name avatar level totalXP')
      .populate('activeChallengeId')

    await Promise.all(
      groups.map((group) => resetWeeklyMinutesIfNeeded(group)),
    )

    const payload = groups.map((group) => ({
      ...group.toObject(),
      memberCount: group.members.length,
      currentUserRole: getMember(group, req.user._id)?.role || 'member',
    }))

    return res.json({ success: true, count: payload.length, groups: payload })
  } catch (error) {
    next(error)
  }
}

export async function getGroupById(req, res, next) {
  try {
    const group = await findMemberGroup(req.params.groupId, req.user._id)
    if (!group) {
      return res.status(404).json({ message: 'Group not found' })
    }

    await resetWeeklyMinutesIfNeeded(group)
    await populateGroup(group)

    return res.json({
      group,
      activeChallenge: group.activeChallengeId || null,
    })
  } catch (error) {
    next(error)
  }
}

export async function createChallenge(req, res, next) {
  try {
    const group = await findMemberGroup(req.params.groupId, req.user._id)
    if (!group) {
      return res.status(404).json({ message: 'Group not found' })
    }
    if (!canManageChallenge(group, req.user._id)) {
      return res
        .status(403)
        .json({ message: 'Only group owners and admins can create challenges' })
    }

    const title = cleanText(req.body.title, 100)
    const targetHours = Number(req.body.targetHours)
    const durationDays = Number(req.body.durationDays)
    const rewardXP = req.body.rewardXP === undefined ? 500 : Number(req.body.rewardXP)

    if (!title) {
      return res.status(400).json({ message: 'Challenge title is required' })
    }
    if (!Number.isFinite(targetHours) || targetHours <= 0) {
      return res.status(400).json({ message: 'targetHours must be greater than 0' })
    }
    if (!Number.isFinite(durationDays) || durationDays <= 0) {
      return res.status(400).json({ message: 'durationDays must be greater than 0' })
    }
    if (!Number.isFinite(rewardXP) || rewardXP < 0) {
      return res.status(400).json({ message: 'rewardXP must be a non-negative number' })
    }

    const startDate = new Date()
    const challenge = await GroupChallenge.create({
      groupId: group._id,
      title,
      targetHours,
      currentMinutes: 0,
      startDate,
      endDate: new Date(startDate.getTime() + durationDays * 24 * 60 * 60 * 1000),
      rewardXP,
      contributors: [],
    })

    group.activeChallengeId = challenge._id
    await group.save()

    return res.status(201).json({ challenge, group })
  } catch (error) {
    next(error)
  }
}

export async function postMessage(req, res, next) {
  try {
    const group = await findMemberGroup(req.params.groupId, req.user._id)
    if (!group) {
      return res.status(404).json({ message: 'Group not found' })
    }

    const content = cleanText(req.body.content, 1000)
    if (!content) {
      return res.status(400).json({ message: 'Message content is required' })
    }

    const message = await GroupMessage.create({
      groupId: group._id,
      senderId: req.user._id,
      content,
      attachments: sanitizeAttachments(req.body.attachments),
    })
    const populatedMessage = await message.populate(
      'senderId',
      'name avatar level totalXP',
    )
    req.io?.to(`group_${group._id}`).emit('new_message', populatedMessage)

    return res.status(201).json({ message: populatedMessage })
  } catch (error) {
    next(error)
  }
}

export async function getMessages(req, res, next) {
  try {
    const group = await findMemberGroup(req.params.groupId, req.user._id)
    if (!group) {
      return res.status(404).json({ message: 'Group not found' })
    }

    const messages = await GroupMessage.find({ groupId: group._id })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean()
    messages.reverse()
    await User.populate(messages, {
      path: 'senderId',
      select: 'name avatar level totalXP',
    })

    return res.json({ messages })
  } catch (error) {
    next(error)
  }
}

export async function leaveGroup(req, res, next) {
  try {
    const group = await findMemberGroup(req.params.groupId, req.user._id)
    if (!group) {
      return res.status(404).json({ message: 'Group not found' })
    }

    if (isSameId(group.ownerId, req.user._id) && group.members.length > 1) {
      const candidates = group.members
        .filter((member) => !isSameId(memberUserId(member), req.user._id))
        .sort((first, second) => {
          const roleOrder = { owner: 0, admin: 1, member: 2 }
          const roleDifference = roleOrder[first.role] - roleOrder[second.role]
          if (roleDifference !== 0) {
            return roleDifference
          }
          return new Date(first.joinedAt || 0) - new Date(second.joinedAt || 0)
        })
      const successor = candidates[0]
      if (successor) {
        group.ownerId = successor.user
        successor.role = 'owner'
      }
    }

    group.members = group.members.filter(
      (member) => !isSameId(memberUserId(member), req.user._id),
    )

    if (group.members.length === 0) {
      await GroupChallenge.deleteMany({ groupId: group._id })
      await GroupMessage.deleteMany({ groupId: group._id })
      await StudyGroup.deleteOne({ _id: group._id })
      return res.json({ success: true, message: 'Left group', groupDeleted: true })
    }

    await group.save()
    return res.json({ success: true, message: 'Left group', groupDeleted: false })
  } catch (error) {
    next(error)
  }
}

export async function updateChallenge(req, res, next) {
  try {
    const group = req.group
    if (!group.activeChallengeId) {
      return res.status(404).json({ message: 'No active challenge found' })
    }

    const challenge = await GroupChallenge.findById(group.activeChallengeId)
    if (!challenge) {
      group.activeChallengeId = null
      await group.save()
      return res.status(404).json({ message: 'No active challenge found' })
    }

    const title = cleanText(req.body.title, 100)
    const targetHours = Number(req.body.targetHours)
    const rewardXP = Number(req.body.rewardXP)
    const endDate = new Date(req.body.endDate)

    if (!title) {
      return res.status(400).json({ message: 'Challenge title is required' })
    }
    if (!Number.isFinite(targetHours) || targetHours <= 0) {
      return res.status(400).json({ message: 'targetHours must be greater than 0' })
    }
    if (!Number.isFinite(rewardXP) || rewardXP < 50) {
      return res.status(400).json({ message: 'rewardXP must be at least 50' })
    }
    if (Number.isNaN(endDate.getTime())) {
      return res.status(400).json({ message: 'endDate must be a valid date' })
    }

    challenge.title = title
    challenge.targetHours = targetHours
    challenge.rewardXP = rewardXP
    challenge.endDate = endDate
    await challenge.save()

    req.io?.to(`group_${group._id}`).emit('challenge_updated', challenge)

    return res.json({ challenge, group })
  } catch (error) {
    next(error)
  }
}

export async function cancelChallenge(req, res, next) {
  try {
    const group = req.group
    if (!group.activeChallengeId) {
      return res.status(404).json({ message: 'No active challenge found' })
    }

    const challengeId = group.activeChallengeId
    const challenge = await GroupChallenge.findById(challengeId)
    const conclude =
      req.body?.conclude === true || req.body?.conclude === 'true'

    if (challenge) {
      if (conclude) {
        challenge.isCompleted = true
        await challenge.save()
        await rewardChallengeContributors(challenge)
      } else {
        await GroupChallenge.deleteOne({ _id: challenge._id })
      }
    }

    group.activeChallengeId = null
    await group.save()

    req.io?.to(`group_${group._id}`).emit('challenge_ended', {
      challengeId: String(challengeId),
      concluded: conclude,
    })

    return res.json({ success: true, concluded: conclude })
  } catch (error) {
    next(error)
  }
}

export async function updateGroupInfo(req, res, next) {
  try {
    const group = req.group
    const name = cleanText(req.body.name, 80)
    const description = cleanText(req.body.description, 300)

    if (!name) {
      return res.status(400).json({ message: 'Group name is required' })
    }

    group.name = name
    group.description = description
    await group.save()
    await populateGroup(group)

    req.io?.to(`group_${group._id}`).emit('group_updated', group)

    return res.json({ group })
  } catch (error) {
    next(error)
  }
}

export async function regenerateInviteCode(req, res, next) {
  try {
    const group = req.group
    group.inviteCode = await generateInviteCode()
    await group.save()
    await populateGroup(group)

    req.io?.to(`group_${group._id}`).emit('group_updated', group)

    return res.json({ inviteCode: group.inviteCode, group })
  } catch (error) {
    next(error)
  }
}

export async function updateMemberRole(req, res, next) {
  try {
    const group = req.group
    const targetId = req.params.memberUserId
    const role = req.body.role
    const member = group.members.find((entry) =>
      isSameId(memberUserId(entry), targetId),
    )

    if (!member) {
      return res.status(404).json({ message: 'Member not found' })
    }
    if (member.role === 'owner') {
      return res.status(400).json({ message: 'Owner role cannot be changed' })
    }
    if (!['admin', 'member'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role' })
    }

    member.role = role
    await group.save()
    await populateGroup(group)

    req.io?.to(`group_${group._id}`).emit('group_updated', group)

    return res.json({ group })
  } catch (error) {
    next(error)
  }
}

export async function kickMember(req, res, next) {
  try {
    const group = req.group
    const actor = getMember(group, req.user._id)
    const targetId = req.params.memberUserId
    const target = group.members.find((entry) =>
      isSameId(memberUserId(entry), targetId),
    )

    if (!target) {
      return res.status(404).json({ message: 'Member not found' })
    }
    if (isSameId(memberUserId(target), req.user._id)) {
      return res.status(400).json({ message: 'You cannot remove yourself' })
    }
    if (target.role === 'owner') {
      return res.status(400).json({ message: 'The group owner cannot be removed' })
    }
    if (actor?.role !== 'owner' && target.role === 'admin') {
      return res.status(403).json({ message: 'Only the owner can remove admins' })
    }

    group.members = group.members.filter(
      (entry) => !isSameId(memberUserId(entry), targetId),
    )
    await group.save()
    await populateGroup(group)

    req.io?.to(`group_${group._id}`).emit('group_updated', group)

    return res.json({ group })
  } catch (error) {
    next(error)
  }
}

export async function disbandGroup(req, res, next) {
  try {
    const group = req.group
    const groupId = group._id

    await GroupChallenge.deleteMany({ groupId })
    await GroupMessage.deleteMany({ groupId })
    await StudyGroup.deleteOne({ _id: groupId })

    req.io?.to(`group_${groupId}`).emit('group_deleted', {
      groupId: String(groupId),
    })

    return res.json({ success: true, groupId: String(groupId) })
  } catch (error) {
    next(error)
  }
}
