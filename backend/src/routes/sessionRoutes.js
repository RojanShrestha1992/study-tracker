import { Router } from 'express'
import {
  completeSession,
  createSession,
  getSessions,
  getRecentSessions,
} from '../controllers/sessionController.js'
import { requireAuth } from '../middleware/authMiddleware.js'

const router = Router()

router.post('/complete', requireAuth, completeSession)
router.post('/', requireAuth, createSession)
router.get('/recent', requireAuth, getRecentSessions)
router.get('/', requireAuth, getSessions)

export default router
