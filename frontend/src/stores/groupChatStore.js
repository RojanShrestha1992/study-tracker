import { create } from "zustand";
import api from "../utils/api.js";
import { getSocket } from "../utils/socket.js";

const sameId = (left, right) =>
  Boolean(left && right && String(left) === String(right));

const reactionUserId = (reaction) =>
  reaction?.user?._id || reaction?.user?.id || reaction?.user;

function normalizeReactions(reactions) {
  if (!Array.isArray(reactions)) return [];
  return reactions.map((reaction) => ({
    user: String(reactionUserId(reaction)),
    createdAt: reaction.createdAt,
  }));
}

function normalizeMessage(message = {}) {
  const rawSender = message.senderId || {};
  const sender =
    typeof rawSender === "object" ? { ...rawSender } : { _id: rawSender };

  sender.username = sender.username || sender.name || "Member";
  sender.currentLevel = sender.currentLevel || sender.level || 1;

  const text = message.text || message.content || "";
  let file = message.file || null;

  if (!file && Array.isArray(message.attachments) && message.attachments.length) {
    const attachment = message.attachments[0];
    file = {
      url: attachment.url,
      originalName: attachment.title,
      fileType: attachment.resourceType === "pdf" ? "pdf" : "document",
      fileSize: null,
    };
  }

  return {
    ...message,
    senderId: sender,
    text,
    content: text,
    file,
    reactions: normalizeReactions(message.reactions),
  };
}

function upsertMessage(messages, incoming) {
  const id = incoming?._id || incoming?.id;
  if (!id) return messages;

  const index = messages.findIndex(
    (message) => String(message._id || message.id) === String(id),
  );
  if (index < 0) return [...messages, incoming];

  const next = [...messages];
  next[index] = incoming;
  return next;
}

function toggleReactionsLocally(reactions, currentUserId) {
  const exists = reactions.some((reaction) =>
    sameId(reactionUserId(reaction), currentUserId),
  );

  if (exists) {
    return reactions.filter(
      (reaction) => !sameId(reactionUserId(reaction), currentUserId),
    );
  }

  return [
    ...reactions,
    { user: currentUserId, createdAt: new Date().toISOString() },
  ];
}

let messageListener = null;
let reactionListener = null;
let activityListener = null;
let boundSocket = null;
let initializedGroupId = null;

function detachSocketListeners() {
  const socket = boundSocket || getSocket();
  if (socket) {
    if (messageListener) socket.off("new_message", messageListener);
    if (reactionListener) {
      socket.off("message_reaction_updated", reactionListener);
    }
    if (activityListener) socket.off("group_activity", activityListener);
  }

  messageListener = null;
  reactionListener = null;
  activityListener = null;
  boundSocket = null;
  initializedGroupId = null;
}

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

export const useGroupChatStore = create((set, get) => ({
  messages: [],
  activeGroupId: null,
  isLoadingHistory: false,
  error: null,

  clearError: () => set({ error: null }),

  initializeGroupChat: async (groupId) => {
    if (!groupId) return;
    if (initializedGroupId === groupId && boundSocket) return;

    const previousGroupId = get().activeGroupId;
    set({
      activeGroupId: groupId,
      isLoadingHistory: true,
      error: null,
      messages: [],
    });

    try {
      const { data } = await api.get(`/api/groups/${groupId}/messages`);
      if (get().activeGroupId !== groupId) return;
      set({
        messages: (data.messages || []).map(normalizeMessage),
        isLoadingHistory: false,
      });
    } catch (error) {
      if (get().activeGroupId !== groupId) return;
      set({
        error: getErrorMessage(error, "Failed to load chat history"),
        isLoadingHistory: false,
      });
    }

    detachSocketListeners();
    const socket = getSocket();
    if (!socket) return;
    if (!socket.connected) socket.connect();
    if (previousGroupId && !sameId(previousGroupId, groupId)) {
      socket.emit("leave_group", previousGroupId);
    }
    socket.emit("join_group", groupId);

    messageListener = (incoming) => {
      const incomingGroupId = incoming?.groupId;
      if (incomingGroupId && !sameId(incomingGroupId, get().activeGroupId)) {
        return;
      }
      const normalized = normalizeMessage(incoming);
      set((state) => ({ messages: upsertMessage(state.messages, normalized) }));
    };

    reactionListener = ({ messageId, reactions } = {}) => {
      const normalizedReactions = normalizeReactions(reactions);
      set((state) => ({
        messages: state.messages.map((message) =>
          sameId(message._id || message.id, messageId)
            ? { ...message, reactions: normalizedReactions }
            : message,
        ),
      }));
    };

    activityListener = (incoming) => {
      const incomingGroupId = incoming?.groupId;
      if (incomingGroupId && !sameId(incomingGroupId, get().activeGroupId)) {
        return;
      }
      const activity = {
        ...incoming,
        _id: incoming?._id || incoming?.id || `activity-${Date.now()}`,
        kind: "activity",
      };
      set((state) => ({ messages: upsertMessage(state.messages, activity) }));
    };

    socket.on("new_message", messageListener);
    socket.on("message_reaction_updated", reactionListener);
    socket.on("group_activity", activityListener);
    boundSocket = socket;
    initializedGroupId = groupId;
  },

  disconnectGroupChat: (groupId) => {
    const socket = boundSocket || getSocket();
    if (socket && groupId) socket.emit("leave_group", groupId);
    detachSocketListeners();
    set({ activeGroupId: null, messages: [], isLoadingHistory: false });
  },

  sendMessage: async (text, file) => {
    const groupId = get().activeGroupId;
    if (!groupId) return null;

    const formData = new FormData();
    const trimmedText = String(text || "").trim();
    if (trimmedText) formData.append("text", trimmedText);
    if (file) formData.append("attachment", file);

    try {
      const { data } = await api.post(
        `/api/groups/${groupId}/messages`,
        formData,
      );
      const message = normalizeMessage(data.message);
      set((state) => ({ messages: upsertMessage(state.messages, message) }));
      return message;
    } catch (error) {
      const message = getErrorMessage(error, "Failed to send message");
      set({ error: message });
      throw new Error(message, { cause: error });
    }
  },

  toggleReaction: async (messageId, currentUserId) => {
    const groupId = get().activeGroupId;
    if (!groupId) return null;

    const previousMessages = get().messages;
    set((state) => ({
      messages: state.messages.map((message) =>
        sameId(message._id || message.id, messageId)
          ? {
              ...message,
              reactions: toggleReactionsLocally(
                message.reactions || [],
                currentUserId,
              ),
            }
          : message,
      ),
    }));

    try {
      const { data } = await api.patch(
        `/api/groups/${groupId}/messages/${messageId}/react`,
      );
      const reactions = normalizeReactions(data.reactions);
      set((state) => ({
        messages: state.messages.map((message) =>
          sameId(message._id || message.id, messageId)
            ? { ...message, reactions }
            : message,
        ),
      }));
      return reactions;
    } catch (error) {
      const message = getErrorMessage(error, "Failed to update reaction");
      set({ messages: previousMessages, error: message });
      throw new Error(message, { cause: error });
    }
  },
}));

export default useGroupChatStore;
