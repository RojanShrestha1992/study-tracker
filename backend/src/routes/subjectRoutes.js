import { Router } from 'express'
import {
  getSubjects,
  getSubject,
  createSubject,
  updateSubject,
  deleteSubject,
} from '../controllers/subjectController.js'
import { requireAuth } from '../middleware/authMiddleware.js'

const router = Router()

router.get('/', requireAuth, getSubjects)
router.get('/:id', requireAuth, getSubject)
router.post('/', requireAuth, createSubject)
router.put('/:id', requireAuth, updateSubject)
router.delete('/:id', requireAuth, deleteSubject)

export default router
