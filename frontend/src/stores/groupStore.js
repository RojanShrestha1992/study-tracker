import { create } from "zustand";
import api from "../utils/api.js";
import { getSocket } from "../utils/socket";
import { useGroupChatStore } from "./groupChatStore.js";

const ACTIVE_GROUP_STORAGE_KEY = "studymitra_active_group_id";

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

const sameId = (left, right) =>
  Boolean(left && right && String(left) === String(right));

const groupIdOf = (group) => group?._id || group?.id;

const readStoredGroupId = () => {
  try {
    return window.localStorage.getItem(ACTIVE_GROUP_STORAGE_KEY);
  } catch {
    return null;
  }
};

const persistActiveGroupId = (groupId) => {
  try {
    if (groupId) {
      window.localStorage.setItem(ACTIVE_GROUP_STORAGE_KEY, groupId);
    } else {
      window.localStorage.removeItem(ACTIVE_GROUP_STORAGE_KEY);
    }
  } catch {
    return;
  }
};

const upsertGroup = (groups, group) => [
  group,
  ...groups.filter((entry) => !sameId(groupIdOf(entry), groupIdOf(group))),
];

let messageListener = null;
let presenceListener = null;
let challengeUpdatedListener = null;
let challengeEndedListener = null;
let groupUpdatedListener = null;
let groupDeletedListener = null;
let connectListener = null;

function detachGroupListeners() {
  const socket = getSocket();
  if (socket) {
    if (connectListener) socket.off("connect", connectListener);
    if (messageListener) socket.off("new_message", messageListener);
    if (presenceListener) socket.off("presence_update", presenceListener);
    if (challengeUpdatedListener) {
      socket.off("challenge_updated", challengeUpdatedListener);
    }
    if (challengeEndedListener) {
      socket.off("challenge_ended", challengeEndedListener);
    }
    if (groupUpdatedListener) socket.off("group_updated", groupUpdatedListener);
    if (groupDeletedListener) socket.off("group_deleted", groupDeletedListener);
  }

  connectListener = null;
  messageListener = null;
  presenceListener = null;
  challengeUpdatedListener = null;
  challengeEndedListener = null;
  groupUpdatedListener = null;
  groupDeletedListener = null;
}

export const useGroupStore = create((set, get) => ({
  myGroups: [],
  activeGroupId: readStoredGroupId(),
  activeGroup: null,
  activeChallenge: null,
  messages: [],
  activePresence: [],
  isLoading: false,
  isMessagesLoading: false,
  error: null,
  isCreateModalOpen: false,
  isJoinModalOpen: false,
  isChallengeModalOpen: false,
  isEditChallengeOpen: false,
  isGroupSettingsOpen: false,

  clearError: () => set({ error: null }),
  selectGroup: (groupId) => get().switchActiveGroup(groupId),
  setActiveGroup: (groupId) => get().switchActiveGroup(groupId),
  joinGroupByCode: (inviteCode) => get().joinGroup(inviteCode),
  setCreateModalOpen: (isOpen) => set({ isCreateModalOpen: isOpen }),
  setJoinModalOpen: (isOpen) => set({ isJoinModalOpen: isOpen }),
  setChallengeModalOpen: (isOpen) => set({ isChallengeModalOpen: isOpen }),
  setEditChallengeOpen: (isOpen) => set({ isEditChallengeOpen: isOpen }),
  setGroupSettingsOpen: (isOpen) => set({ isGroupSettingsOpen: isOpen }),
  setPresence: (presence) =>
    set({ activePresence: Array.isArray(presence) ? presence : [] }),

  applyGroupUpdate: (group) => {
    if (!group) return;
    const groupId = group._id || group.id;
    set((state) => ({
      activeGroup: sameId(state.activeGroupId, groupId) ? group : state.activeGroup,
      myGroups: state.myGroups.map((entry) =>
        sameId(entry._id || entry.id, groupId) ? group : entry,
      ),
    }));
  },

  switchActiveGroup: async (groupId, options = {}) => {
    if (!groupId) {
      const previousGroupId = get().activeGroupId;
      useGroupChatStore.getState().disconnectGroupChat(previousGroupId);
      get().unsubscribeFromGroupChat(previousGroupId);
      persistActiveGroupId(null);
      set({
        activeGroupId: null,
        activeGroup: null,
        activeChallenge: null,
        messages: [],
        activePresence: [],
        isEditChallengeOpen: false,
        isGroupSettingsOpen: false,
      });
      return null;
    }

    const targetGroup =
      options.group || get().myGroups.find((group) => sameId(groupIdOf(group), groupId));
    if (!targetGroup) return null;

    const previousGroupId = get().activeGroupId;
    useGroupChatStore.getState().disconnectGroupChat(previousGroupId);
    get().unsubscribeFromGroupChat(previousGroupId);

    persistActiveGroupId(groupId);
    set((state) => ({
      myGroups: upsertGroup(state.myGroups, targetGroup),
      activeGroupId: groupId,
      activeGroup: targetGroup,
      activeChallenge: targetGroup.activeChallengeId || null,
      messages: [],
      activePresence: [],
      error: null,
      isEditChallengeOpen: false,
      isGroupSettingsOpen: false,
    }));

    void useGroupChatStore.getState().initializeGroupChat(groupId);
    get().subscribeToGroupChat(groupId);

    try {
      const { data } = await api.get(`/api/groups/${groupId}`);
      if (!sameId(get().activeGroupId, groupId)) return data.group;
      set({
        activeGroup: data.group,
        activeChallenge: data.activeChallenge || null,
      });
      return data.group;
    } catch (error) {
      if (!sameId(get().activeGroupId, groupId)) return null;
      set({ error: getErrorMessage(error, "Could not load group") });
      return null;
    }
  },

  fetchMyGroups: async (selectFirst = true) => {
    set({ isLoading: true, error: null });
    try {
      const { data } = await api.get("/api/groups/my-groups");
      const groups = data.groups || [];
      const storedId = readStoredGroupId() || get().activeGroupId;
      const storedGroup = groups.find((group) => sameId(groupIdOf(group), storedId));
      const selected = storedGroup || (selectFirst ? groups[0] : null) || null;

      set({
        myGroups: groups,
        activeGroupId: groupIdOf(selected),
        activeGroup: selected,
        activeChallenge: selected?.activeChallengeId || null,
        isLoading: false,
      });

      if (selected) {
        await get().switchActiveGroup(groupIdOf(selected), { group: selected });
      } else {
        await get().switchActiveGroup(null);
      }

      return groups;
    } catch (error) {
      set({
        error: getErrorMessage(error, "Could not load groups"),
        isLoading: false,
      });
      return [];
    }
  },

  createGroup: async (form) => {
    set({ error: null });
    try {
      const { data } = await api.post("/api/groups", form);
      const newGroup = data.group;
      set((state) => ({ myGroups: upsertGroup(state.myGroups, newGroup) }));
      await get().switchActiveGroup(groupIdOf(newGroup), { group: newGroup });
      set({ isCreateModalOpen: false });
      return newGroup;
    } catch (error) {
      const message = getErrorMessage(error, "Could not create group");
      set({ error: message });
      throw new Error(message, { cause: error });
    }
  },

  joinGroup: async (inviteCode) => {
    set({ error: null });
    try {
      const { data } = await api.post("/api/groups/join", { inviteCode });
      const joinedGroup = data.group;
      set((state) => ({ myGroups: upsertGroup(state.myGroups, joinedGroup) }));
      await get().switchActiveGroup(groupIdOf(joinedGroup), { group: joinedGroup });
      set({ isJoinModalOpen: false });
      return joinedGroup;
    } catch (error) {
      const message = getErrorMessage(error, "Could not join group");
      set({ error: message });
      throw new Error(message, { cause: error });
    }
  },

  createChallenge: async (groupId, form) => {
    set({ error: null });
    try {
      const { data } = await api.post(`/api/groups/${groupId}/challenges`, form);
      set({
        activeChallenge: data.challenge,
        isChallengeModalOpen: false,
        activeGroup: get().activeGroup
          ? { ...get().activeGroup, activeChallengeId: data.challenge._id }
          : get().activeGroup,
      });
      return data.challenge;
    } catch (error) {
      const message = getErrorMessage(error, "Could not create challenge");
      set({ error: message });
      throw new Error(message, { cause: error });
    }
  },

  updateChallenge: async (groupId, form) => {
    set({ error: null });
    try {
      const { data } = await api.put(`/api/groups/${groupId}/challenge`, form);
      set({ activeChallenge: data.challenge, isEditChallengeOpen: false });
      return data.challenge;
    } catch (error) {
      const message = getErrorMessage(error, "Could not update challenge");
      set({ error: message });
      throw new Error(message, { cause: error });
    }
  },

  cancelChallenge: async (groupId, { conclude = false } = {}) => {
    set({ error: null });
    try {
      await api.delete(`/api/groups/${groupId}/challenge`, {
        data: { conclude },
      });
      set((state) => ({
        activeChallenge: null,
        isEditChallengeOpen: false,
        activeGroup: state.activeGroup
          ? { ...state.activeGroup, activeChallengeId: null }
          : null,
        myGroups: state.myGroups.map((group) =>
          sameId(group._id, groupId)
            ? { ...group, activeChallengeId: null }
            : group,
        ),
      }));
      return true;
    } catch (error) {
      const message = getErrorMessage(error, "Could not end challenge");
      set({ error: message });
      throw new Error(message, { cause: error });
    }
  },

  updateGroupInfo: async (groupId, form) => {
    set({ error: null });
    try {
      const { data } = await api.put(`/api/groups/${groupId}`, form);
      get().applyGroupUpdate(data.group);
      set({ isGroupSettingsOpen: false });
      return data.group;
    } catch (error) {
      const message = getErrorMessage(error, "Could not update group");
      set({ error: message });
      throw new Error(message, { cause: error });
    }
  },

  regenerateInviteCode: async (groupId) => {
    set({ error: null });
    try {
      const { data } = await api.patch(
        `/api/groups/${groupId}/regenerate-code`,
      );
      get().applyGroupUpdate(data.group);
      return data.group;
    } catch (error) {
      const message = getErrorMessage(error, "Could not regenerate invite code");
      set({ error: message });
      throw new Error(message, { cause: error });
    }
  },

  updateMemberRole: async (groupId, memberUserId, role) => {
    set({ error: null });
    try {
      const { data } = await api.patch(
        `/api/groups/${groupId}/members/${memberUserId}/role`,
        { role },
      );
      get().applyGroupUpdate(data.group);
      return data.group;
    } catch (error) {
      const message = getErrorMessage(error, "Could not update member role");
      set({ error: message });
      throw new Error(message, { cause: error });
    }
  },

  kickMember: async (groupId, memberUserId) => {
    set({ error: null });
    try {
      const { data } = await api.delete(
        `/api/groups/${groupId}/members/${memberUserId}`,
      );
      get().applyGroupUpdate(data.group);
      return data.group;
    } catch (error) {
      const message = getErrorMessage(error, "Could not remove member");
      set({ error: message });
      throw new Error(message, { cause: error });
    }
  },

  disbandGroup: async (groupId) => {
    set({ error: null });
    try {
      await api.delete(`/api/groups/${groupId}`);
      const remaining = get().myGroups.filter(
        (group) => !sameId(groupIdOf(group), groupId),
      );
      set({ myGroups: remaining });
      if (remaining.length) {
        await get().switchActiveGroup(groupIdOf(remaining[0]), {
          group: remaining[0],
        });
      } else {
        await get().switchActiveGroup(null);
      }
      return true;
    } catch (error) {
      const message = getErrorMessage(error, "Could not disband group");
      set({ error: message });
      throw new Error(message, { cause: error });
    }
  },

  sendMessage: async (groupId, message = {}) => {
    set({ error: null });
    try {
      const payload = { content: message.content || "" };
      if (Array.isArray(message.attachments) && message.attachments.length) {
        payload.attachments = message.attachments;
      }
      await api.post(`/api/groups/${groupId}/messages`, payload);
      return true;
    } catch (error) {
      const message = getErrorMessage(error, "Could not send message");
      set({ error: message });
      throw new Error(message, { cause: error });
    }
  },

  leaveGroup: async (groupId) => {
    set({ error: null });
    try {
      await api.post(`/api/groups/${groupId}/leave`);
      const remaining = get().myGroups.filter(
        (group) => !sameId(groupIdOf(group), groupId),
      );
      set({ myGroups: remaining });
      if (remaining.length) {
        await get().switchActiveGroup(groupIdOf(remaining[0]), {
          group: remaining[0],
        });
      } else {
        await get().switchActiveGroup(null);
      }
      return true;
    } catch (error) {
      const message = getErrorMessage(error, "Could not leave group");
      set({ error: message });
      throw new Error(message, { cause: error });
    }
  },

  subscribeToGroupChat: (groupId) => {
    const socket = getSocket();
    detachGroupListeners();
    if (!socket || !groupId) return;

    messageListener = (message) => {
      if (message?.groupId && !sameId(message.groupId, groupId)) return;
      const exists = get().messages.some((entry) =>
        sameId(entry._id || entry.id, message?._id || message?.id),
      );
      if (!exists) set((state) => ({ messages: [...state.messages, message] }));
    };

    presenceListener = (presence) => get().setPresence(presence);

    challengeUpdatedListener = (challenge) => {
      if (challenge?.groupId && !sameId(challenge.groupId, groupId)) return;
      const currentChallenge = get().activeChallenge;
      if (currentChallenge && !sameId(currentChallenge._id, challenge?._id)) {
        return;
      }
      set({ activeChallenge: challenge });
    };

    challengeEndedListener = ({ challengeId } = {}) => {
      const currentChallenge = get().activeChallenge;
      if (
        currentChallenge &&
        challengeId &&
        !sameId(currentChallenge._id, challengeId)
      ) {
        return;
      }
      set((state) => ({
        activeChallenge: null,
        isEditChallengeOpen: false,
        activeGroup: state.activeGroup
          ? { ...state.activeGroup, activeChallengeId: null }
          : null,
        myGroups: state.myGroups.map((group) =>
          sameId(group._id, groupId) ? { ...group, activeChallengeId: null } : group,
        ),
      }));
    };

    groupUpdatedListener = (group) => {
      if (!sameId(group?._id || group?.id, groupId)) return;
      get().applyGroupUpdate(group);
    };

    groupDeletedListener = ({ groupId: deletedGroupId } = {}) => {
      if (!sameId(deletedGroupId, groupId)) return;
      set({
        activeGroupId: null,
        activeGroup: null,
        activeChallenge: null,
        messages: [],
        activePresence: [],
        isEditChallengeOpen: false,
        isGroupSettingsOpen: false,
      });
    };

    connectListener = () => {
      socket.emit("join_group", groupId);
      socket.emit("get_group_presence", groupId);
    };

    socket.on("connect", connectListener);
    socket.on("new_message", messageListener);
    socket.on("presence_update", presenceListener);
    socket.on("challenge_updated", challengeUpdatedListener);
    socket.on("challenge_ended", challengeEndedListener);
    socket.on("group_updated", groupUpdatedListener);
    socket.on("group_deleted", groupDeletedListener);

    socket.emit("join_group", groupId);
    socket.emit("get_group_presence", groupId);
  },

  unsubscribeFromGroupChat: (explicitGroupId = null) => {
    const socket = getSocket();
    const groupId = explicitGroupId || get().activeGroupId;
    if (socket && groupId) socket.emit("leave_group", groupId);

    detachGroupListeners();
    set({ activePresence: [] });
  },
}));

export default useGroupStore;
