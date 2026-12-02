import { isValidObjectId } from 'mongoose'
import StudyGroup from '../models/StudyGroup.js'

function memberUserId(member) {
  return member?.user?._id ? String(member.user._id) : String(member?.user)
}

async function loadGroup(req, res) {
  const { groupId } = req.params
  if (!isValidObjectId(groupId)) {
    res.status(400).json({ success: false, message: 'Invalid group id' })
    return null
  }

  const group = await StudyGroup.findById(groupId)
  if (!group) {
    res.status(404).json({ success: false, message: 'Group not found' })
    return null
  }

  return group
}

export async function isGroupAdmin(req, res, next) {
  try {
    const group = await loadGroup(req, res)
    if (!group) return undefined

    const member = group.members.find(
      (entry) => memberUserId(entry) === String(req.user._id),
    )
    if (!member || !['owner', 'admin'].includes(member.role)) {
      return res
        .status(403)
        .json({ success: false, message: 'Admin privileges required' })
    }

    req.group = group
    req.memberRole = member.role
    return next()
  } catch (error) {
    return next(error)
  }
}

export async function isGroupOwner(req, res, next) {
  try {
    const group = await loadGroup(req, res)
    if (!group) return undefined

    const member = group.members.find(
      (entry) => memberUserId(entry) === String(req.user._id),
    )
    if (!member || member.role !== 'owner') {
      return res
        .status(403)
        .json({ success: false, message: 'Owner privileges required' })
    }

    req.group = group
    req.memberRole = 'owner'
    return next()
  } catch (error) {
    return next(error)
  }
}
