import { Router } from "express";
import {
  getTasks,
  createTask,
  completeTask,
  deleteTask,
  bulkCreateTasks,
} from "../controllers/taskController.js";
import { requireAuth } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", requireAuth, getTasks);
router.post("/", requireAuth, createTask);
router.put("/:id/complete", requireAuth, completeTask);
router.delete("/:id", requireAuth, deleteTask);
router.post("/bulk", requireAuth, bulkCreateTasks);

export default router;
