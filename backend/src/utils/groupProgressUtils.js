import StudyGroup from '../models/StudyGroup.js'
import GroupChallenge from '../models/GroupChallenge.js'
import { addXP } from './xpUtils.js'
import { resetWeeklyMinutesIfNeeded } from './weekUtils.js'

export async function rewardChallengeContributors(challenge) {
  const rewardedUsers = []

  for (const entry of challenge.contributors || []) {
    const beneficiary = entry.user
    const claimed = await GroupChallenge.findOneAndUpdate(
      {
        _id: challenge._id,
        rewardClaimedUsers: { $ne: beneficiary },
      },
      { $addToSet: { rewardClaimedUsers: beneficiary } },
      { new: true },
    )
    if (!claimed) {
      continue
    }
    try {
      if (challenge.rewardXP > 0) {
        await addXP(beneficiary, challenge.rewardXP)
      }
    } catch {
      continue
    }
    rewardedUsers.push(String(beneficiary))
  }

  return rewardedUsers
}

export async function applySessionToGroups({ userId, minutes, xpEarned }) {
  const result = {
    groupsUpdated: 0,
    groupIds: [],
    challengeCompleted: false,
    rewardedUsers: [],
  }

  const studiedMinutes = Number(minutes)
  const earnedXP = Number(xpEarned)
  if (!Number.isFinite(studiedMinutes) || studiedMinutes <= 0) {
    return result
  }

  const groups = await StudyGroup.find({ 'members.user': userId }).select(
    '_id activeChallengeId members weekStart',
  )
  if (groups.length === 0) {
    return result
  }

  await Promise.all(
    groups.map((group) => resetWeeklyMinutesIfNeeded(group)),
  )

  const safeXP = Number.isFinite(earnedXP) ? earnedXP : 0
  await StudyGroup.updateMany(
    { 'members.user': userId },
    {
      $inc: {
        'members.$[member].weeklyStudyMinutes': studiedMinutes,
        'members.$[member].totalContributedXP': safeXP,
        totalGroupXP: safeXP,
      },
    },
    { arrayFilters: [{ 'member.user': userId }] },
  )
  result.groupsUpdated = groups.length
  result.groupIds = groups.map((group) => String(group._id))

  for (const group of groups) {
    if (!group.activeChallengeId) {
      continue
    }

    const challenge = await GroupChallenge.findOne({
      _id: group.activeChallengeId,
      isCompleted: false,
    })
    if (!challenge) {
      continue
    }

    challenge.currentMinutes = (challenge.currentMinutes || 0) + studiedMinutes
    const contributor = challenge.contributors.find(
      (entry) => String(entry.user) === String(userId),
    )
    if (contributor) {
      contributor.minutesContributed =
        (contributor.minutesContributed || 0) + studiedMinutes
    } else {
      challenge.contributors.push({
        user: userId,
        minutesContributed: studiedMinutes,
      })
    }

    const completed = challenge.currentMinutes / 60 >= challenge.targetHours
    if (completed) {
      challenge.isCompleted = true
    }
    await challenge.save()

    if (!completed) {
      continue
    }

    result.challengeCompleted = true
    const rewardedUsers = await rewardChallengeContributors(challenge)
    result.rewardedUsers.push(...rewardedUsers)

    await StudyGroup.updateOne(
      { _id: group._id, activeChallengeId: challenge._id },
      { $set: { activeChallengeId: null } },
    )
  }

  return result
}
