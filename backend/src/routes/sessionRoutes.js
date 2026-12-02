import { Router } from 'express'
import {
  completeSession,
  createSession,
  getSessions,
  getRecentSessions,
  getStudyHeatmap,
} from '../controllers/sessionController.js'
import { requireAuth } from '../middleware/authMiddleware.js'

const router = Router()

router.post('/complete', requireAuth, completeSession)
router.post('/', requireAuth, createSession)
router.get('/heatmap', requireAuth, getStudyHeatmap)
router.get('/recent', requireAuth, getRecentSessions)
router.get('/', requireAuth, getSessions)

export default router
