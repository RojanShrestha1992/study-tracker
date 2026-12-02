import { Router } from "express";
import upload from "../middleware/uploadMiddleware.js";
import { requireAuth } from "../middleware/authMiddleware.js";
import {
  parseSyllabusText,
  parseSyllabusPdf,
  bulkSaveSyllabus,
  getSyllabusBySubject,
  createUnit,
  createSyllabusChapter,
  updateChapterStatus,
  updateExamDate,
  updateUnit,
  deleteUnit,
  updateSyllabusChapter,
  deleteSyllabusChapter,
} from "../controllers/syllabusController.js";

const router = Router();

router.post("/parse-text", requireAuth, parseSyllabusText);
router.post("/parse-pdf", requireAuth, upload.single("pdf"), parseSyllabusPdf);
router.post("/bulk-save", requireAuth, bulkSaveSyllabus);

router.get("/subject/:subjectId", requireAuth, getSyllabusBySubject);
router.put("/subject/:subjectId/exam-date", requireAuth, updateExamDate);

router.post("/unit", requireAuth, createUnit);
router.put("/unit/:unitId", requireAuth, updateUnit);
router.delete("/unit/:unitId", requireAuth, deleteUnit);

router.post("/chapter", requireAuth, createSyllabusChapter);
router.patch("/chapter/:chapterId/status", requireAuth, updateChapterStatus);
router.put("/chapter/:chapterId", requireAuth, updateSyllabusChapter);
router.delete("/chapter/:chapterId", requireAuth, deleteSyllabusChapter);

export default router;
