import jwt from 'jsonwebtoken'
import { isValidObjectId } from 'mongoose'
import { Server } from 'socket.io'
import StudyGroup from '../models/StudyGroup.js'
import User from '../models/User.js'

let io = null
const activeGroupStudying = {}

function normalizeOrigin(origin) {
  return origin?.replace(/\/$/, '')
}

function getAllowedOrigins() {
  const configuredOrigins = (
    process.env.CLIENT_ORIGIN ||
    process.env.CLIENT_URL ||
    'http://localhost:5173'
  )
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)

  return new Set(
    configuredOrigins.flatMap((origin) => [origin, normalizeOrigin(origin)]),
  )
}

export function getIo() {
  return io
}

function emitPresence(groupId) {
  io?.to(`group_${groupId}`).emit(
    'presence_update',
    Object.values(activeGroupStudying[groupId] || {}),
  )
}

function removePresence(groupId, userId) {
  if (!activeGroupStudying[groupId]) return
  delete activeGroupStudying[groupId][userId]
  if (Object.keys(activeGroupStudying[groupId]).length === 0) {
    delete activeGroupStudying[groupId]
  }
}

async function isGroupMember(groupId, userId) {
  if (!isValidObjectId(groupId)) return false
  return Boolean(
    await StudyGroup.exists({ _id: groupId, 'members.user': userId }),
  )
}

export function initSocketServer(server) {
  const allowedOrigins = getAllowedOrigins()

  io = new Server(server, {
    cors: {
      origin: (origin, callback) => {
        if (
          !origin ||
          allowedOrigins.has(origin) ||
          allowedOrigins.has(normalizeOrigin(origin))
        ) {
          callback(null, true)
          return
        }
        callback(new Error('Not allowed by CORS'))
      },
      methods: ['GET', 'POST'],
      credentials: true,
    },
  })

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token
    if (!token) {
      next(new Error('Authentication error: Token required'))
      return
    }

    const secret = process.env.JWT_SECRET
    if (!secret) {
      next(new Error('Authentication error: Server configuration error'))
      return
    }

    try {
      const decoded = jwt.verify(token, secret)
      socket.userId = decoded.userId || decoded.id || decoded._id
      if (!socket.userId) {
        next(new Error('Authentication error: Invalid token'))
        return
      }
      next()
    } catch {
      next(new Error('Authentication error: Invalid token'))
    }
  })

  io.on('connection', (socket) => {
    socket.on('join_group', async (groupId) => {
      if (!(await isGroupMember(groupId, socket.userId))) {
        return
      }
      socket.join(`group_${groupId}`)
    })

    socket.on('leave_group', (groupId) => {
      if (!groupId) return
      socket.leave(`group_${groupId}`)
    })

    socket.on('start_studying_session', async (payload = {}) => {
      const { groupId, username, avatar, subjectName, durationSeconds } = payload
      if (!(await isGroupMember(groupId, socket.userId))) {
        return
      }

      if (socket.presence && socket.presence.groupId !== groupId) {
        removePresence(socket.presence.groupId, socket.userId)
        emitPresence(socket.presence.groupId)
      }

      const profile = await User.findById(socket.userId)
        .select('name avatar level')
        .lean()
      const displayName = String(profile?.name || username || 'Member').slice(
        0,
        80,
      )

      socket.presence = { groupId, userId: socket.userId }
      if (!activeGroupStudying[groupId]) {
        activeGroupStudying[groupId] = {}
      }

      activeGroupStudying[groupId][socket.userId] = {
        userId: socket.userId,
        name: displayName,
        username: displayName,
        level: profile?.level || null,
        avatar: profile?.avatar || avatar || 'avatar1',
        subjectName: String(subjectName || 'Focus session').slice(0, 100),
        remainingSeconds: Math.max(0, Number(durationSeconds) || 0),
        startedAt: Date.now(),
      }

      emitPresence(groupId)
    })

    socket.on('study_progress', (payload = {}) => {
      const groupId = socket.presence?.groupId
      if (!groupId || !activeGroupStudying[groupId]?.[socket.userId]) return

      const remainingSeconds = Number(payload.remainingSeconds)
      if (!Number.isFinite(remainingSeconds) || remainingSeconds < 0) return

      activeGroupStudying[groupId][socket.userId].remainingSeconds =
        Math.floor(remainingSeconds)
      emitPresence(groupId)
    })

    socket.on('stop_studying_session', (payload = {}) => {
      const groupId = socket.presence?.groupId || payload.groupId
      if (!groupId) return

      removePresence(groupId, socket.userId)
      socket.presence = null
      emitPresence(groupId)
    })

    socket.on('get_group_presence', (groupId) => {
      socket.emit(
        'presence_update',
        Object.values(activeGroupStudying[groupId] || {}),
      )
    })

    socket.on('disconnect', () => {
      if (!socket.presence) return
      const { groupId } = socket.presence
      removePresence(groupId, socket.userId)
      socket.presence = null
      emitPresence(groupId)
    })
  })

  return io
}
