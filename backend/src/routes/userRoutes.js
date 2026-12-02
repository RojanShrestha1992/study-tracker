import { Router } from "express";
import {
  getMe,
  updateUsername,
  deleteAccount,
  getUserSettings,
  updateSettings,
  updateAvatar,
  getStats,
  getAvatarUploadAuth,
  completeOnboarding,
  resetOnboarding,
} from "../controllers/userController.js";
import { requireAuth } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/me", requireAuth, getMe);
router.put("/me", requireAuth, updateUsername);
router.delete("/me", requireAuth, deleteAccount);
router.get("/me/settings", requireAuth, getUserSettings);
router.put("/me/settings", requireAuth, updateSettings);
router.patch("/me/settings", requireAuth, updateSettings);
router.put("/me/avatar", requireAuth, updateAvatar);
router.get("/me/avatar-upload-auth", requireAuth, getAvatarUploadAuth);
router.get("/me/stats", requireAuth, getStats);
router.patch("/complete-onboarding", requireAuth, completeOnboarding);
router.patch("/reset-onboarding", requireAuth, resetOnboarding);

export default router;
