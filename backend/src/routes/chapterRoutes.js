import { Router } from 'express'
import {
  getChaptersBySubject,
  createChapter,
  updateChapter,
  updateChapterStatus,
  setCurrentChapter,
  deleteChapter,
} from '../controllers/chapterController.js'
import { requireAuth } from '../middleware/authMiddleware.js'

const router = Router()

router.get('/subject/:subjectId', requireAuth, getChaptersBySubject)
router.post('/', requireAuth, createChapter)
router.put('/:id', requireAuth, updateChapter)
router.patch('/:id/status', requireAuth, updateChapterStatus)
router.patch('/:id/set-current', requireAuth, setCurrentChapter)
router.delete('/:id', requireAuth, deleteChapter)

export default router
