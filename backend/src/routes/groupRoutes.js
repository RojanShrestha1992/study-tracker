import { Router } from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import { isGroupAdmin, isGroupOwner } from "../middleware/groupMiddleware.js";
import { uploadChatAttachment } from "../middleware/chatUpload.js";
import {
  createGroup,
  joinGroupByCode,
  getMyGroups,
  getGroupById,
  createChallenge,
  updateChallenge,
  cancelChallenge,
  updateGroupInfo,
  regenerateInviteCode,
  updateMemberRole,
  kickMember,
  disbandGroup,
  leaveGroup,
} from "../controllers/groupController.js";
import {
  getGroupMessages,
  sendGroupMessage,
  toggleMessageReaction,
} from "../controllers/groupChatController.js";

const router = Router();

router.post("/", requireAuth, createGroup);
router.post("/join", requireAuth, joinGroupByCode);
router.get("/my-groups", requireAuth, getMyGroups);
router.get("/:groupId", requireAuth, getGroupById);
router.post("/:groupId/challenges", requireAuth, createChallenge);
router.put("/:groupId/challenge", requireAuth, isGroupAdmin, updateChallenge);
router.delete(
  "/:groupId/challenge",
  requireAuth,
  isGroupAdmin,
  cancelChallenge,
);
router.put("/:groupId", requireAuth, isGroupAdmin, updateGroupInfo);
router.patch(
  "/:groupId/regenerate-code",
  requireAuth,
  isGroupAdmin,
  regenerateInviteCode,
);
router.patch(
  "/:groupId/members/:memberUserId/role",
  requireAuth,
  isGroupOwner,
  updateMemberRole,
);
router.delete(
  "/:groupId/members/:memberUserId",
  requireAuth,
  isGroupAdmin,
  kickMember,
);
router.get("/:groupId/messages", requireAuth, getGroupMessages);
router.post(
  "/:groupId/messages",
  requireAuth,
  uploadChatAttachment,
  sendGroupMessage,
);
router.patch(
  "/:groupId/messages/:messageId/react",
  requireAuth,
  toggleMessageReaction,
);
router.post("/:groupId/leave", requireAuth, leaveGroup);
router.delete("/:groupId", requireAuth, isGroupOwner, disbandGroup);

export default router;
