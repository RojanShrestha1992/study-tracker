import { Router } from "express";
import upload from "../middleware/uploadMiddleware.js";
import { requireAuth } from "../middleware/authMiddleware.js";
import {
  parseSyllabusText,
  parseSyllabusPdf,
  bulkSaveSyllabus,
} from "../controllers/syllabusController.js";

const router = Router();

router.post("/parse-text", requireAuth, parseSyllabusText);
router.post("/parse-pdf", requireAuth, upload.single("pdf"), parseSyllabusPdf);
router.post("/bulk-save", requireAuth, bulkSaveSyllabus);

export default router;
