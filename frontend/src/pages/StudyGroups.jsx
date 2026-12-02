import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { KeyRound, Plus, Sparkles, Users } from "lucide-react";
import Button from "../components/ui/Button.jsx";
import Modal from "../components/ui/Modal.jsx";
import SkeletonLoader from "../components/ui/SkeletonLoader.jsx";
import useToastStore from "../stores/toastStore.js";
import useUserStore from "../stores/userStore.js";
import useGroupStore from "../stores/groupStore.js";
import GroupWorkspaceHeader from "../components/groups/GroupWorkspaceHeader.jsx";
import InstagramGroupChat from "../components/groups/InstagramGroupChat.jsx";
import SidebarChallengeCard from "../components/groups/SidebarChallengeCard.jsx";
import SidebarLeaderboard from "../components/groups/SidebarLeaderboard.jsx";
import SidebarLivePresence from "../components/groups/SidebarLivePresence.jsx";
import EditChallengeModal from "../components/groups/EditChallengeModal.jsx";
import GroupSettingsModal from "../components/groups/GroupSettingsModal.jsx";
import CreateGroupModal from "../components/groups/CreateGroupModal.jsx";
import JoinGroupModal from "../components/groups/JoinGroupModal.jsx";
import CreateChallengeModal from "../components/groups/CreateChallengeModal.jsx";

function getGroupId(group) {
  return group?._id || group?.id;
}

function sameId(left, right) {
  return Boolean(left && right && String(left) === String(right));
}

function errorMessage(error, fallback) {
  return error?.message || fallback;
}

function StudyGroups() {
  const [modal, setModal] = useState(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);

  const navigate = useNavigate();
  const addToast = useToastStore((state) => state.addToast);
  const currentUser = useUserStore((state) => state.user);
  const {
    myGroups,
    activeGroup,
    activeChallenge,
    activePresence,
    isLoading,
    error,
    clearError,
    isEditChallengeOpen,
    isGroupSettingsOpen,
    fetchMyGroups,
    createGroup,
    joinGroupByCode,
    createChallenge,
    updateChallenge,
    cancelChallenge,
    updateGroupInfo,
    regenerateInviteCode,
    updateMemberRole,
    kickMember,
    disbandGroup,
    setEditChallengeOpen,
    setGroupSettingsOpen,
    leaveGroup,
  } = useGroupStore();

  useEffect(() => {
    void fetchMyGroups(true);
  }, [fetchMyGroups]);

  const currentRole = useMemo(() => {
    const member = activeGroup?.members?.find((entry) =>
      sameId(entry.user?._id || entry.user, currentUser?._id),
    );
    return member?.role || "member";
  }, [activeGroup, currentUser]);

  const canManage = currentRole === "owner" || currentRole === "admin";

  const weeklyHours = useMemo(() => {
    const minutes = (activeGroup?.members || []).reduce(
      (total, member) => total + Number(member.weeklyStudyMinutes || 0),
      0,
    );
    return (minutes / 60).toFixed(1);
  }, [activeGroup]);

  const groupXP = useMemo(
    () => Number(activeGroup?.totalGroupXP || 0).toLocaleString(),
    [activeGroup],
  );

  const openModal = (name) => {
    clearError();
    setModal(name);
  };

  const runAction = async (action, successMessage, fallbackMessage) => {
    setActionBusy(true);
    try {
      const result = await action();
      if (successMessage) addToast(successMessage, "success");
      return result;
    } catch (actionError) {
      addToast(errorMessage(actionError, fallbackMessage), "error");
      return null;
    } finally {
      setActionBusy(false);
    }
  };

  const handleCreateGroup = (payload) =>
    runAction(
      () => createGroup(payload),
      "Group created",
      "Unable to create group",
    );

  const handleJoinGroup = (inviteCode) =>
    runAction(
      () => joinGroupByCode(inviteCode),
      "Joined study group",
      "Unable to join group",
    );

  const handleCreateChallenge = (payload) =>
    runAction(
      () => createChallenge(getGroupId(activeGroup), payload),
      "Challenge started",
      "Unable to create challenge",
    );

  const handleUpdateChallenge = (payload) =>
    runAction(
      () => updateChallenge(getGroupId(activeGroup), payload),
      "Challenge updated",
      "Unable to update challenge",
    );

  const handleEndChallenge = () =>
    runAction(
      () => cancelChallenge(getGroupId(activeGroup), { conclude: true }),
      "Challenge ended",
      "Unable to end challenge",
    );

  const handleUpdateGroupInfo = (payload) =>
    runAction(
      () => updateGroupInfo(getGroupId(activeGroup), payload),
      "Group settings saved",
      "Unable to update group",
    );

  const handleRegenerateInviteCode = () =>
    runAction(
      () => regenerateInviteCode(getGroupId(activeGroup)),
      "Invite code regenerated",
      "Unable to regenerate invite code",
    );

  const handleUpdateRole = (memberUserId, role) =>
    runAction(
      () => updateMemberRole(getGroupId(activeGroup), memberUserId, role),
      "Member role updated",
      "Unable to update member role",
    );

  const handleKickMember = (memberUserId) =>
    runAction(
      () => kickMember(getGroupId(activeGroup), memberUserId),
      "Member removed",
      "Unable to remove member",
    );

  const handleDisbandGroup = () =>
    runAction(
      () => disbandGroup(getGroupId(activeGroup)),
      "Group disbanded",
      "Unable to disband group",
    );

  const handleLeaveGroup = async () => {
    const left = await runAction(
      () => leaveGroup(getGroupId(activeGroup)),
      "Left study group",
      "Unable to leave group",
    );
    if (left) setShowLeaveConfirm(false);
  };

  const handleCopyInviteCode = async () => {
    if (!activeGroup?.inviteCode) return;
    try {
      await navigator.clipboard.writeText(activeGroup.inviteCode);
      setCopiedCode(true);
      addToast("Invite code copied", "success");
      window.setTimeout(() => setCopiedCode(false), 1500);
    } catch {
      addToast("Unable to copy invite code", "error");
    }
  };

  const handleStudyNow = () => {
    navigate("/timer", { state: { boundGroupId: getGroupId(activeGroup) } });
  };

  return (
    <div className="min-h-screen bg-[#FFF8F0] p-4 font-['Outfit'] text-[#3B2F2F] sm:p-6">
      <div className="mx-auto max-w-7xl space-y-4">
        {error ? (
          <div className="rounded-2xl border border-[#F97316]/40 bg-[#F97316]/10 px-4 py-3 text-sm font-semibold text-[#9A3412]">
            {error}
          </div>
        ) : null}

        {isLoading && !activeGroup ? (
          <div className="grid gap-4 lg:grid-cols-3">
            <SkeletonLoader className="h-24" />
            <SkeletonLoader className="h-24" />
            <SkeletonLoader className="h-24" />
            <SkeletonLoader className="h-96 lg:col-span-2" />
            <SkeletonLoader className="h-96" />
          </div>
        ) : myGroups.length === 0 ? (
          <section className="rounded-3xl border border-[#E7DCCF] bg-[#FFFCF7] p-10 text-center shadow-warm">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FEF3C7] text-[#D97706]">
              <Sparkles size={24} aria-hidden="true" />
            </span>
            <h1 className="mt-4 text-2xl font-bold text-[#3B2F2F]">
              Study Groups
            </h1>
            <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-[#7C6A5D]">
              Create a group and invite classmates, or join one with a 6-character
              invite code. Shared sessions keep everyone accountable.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button onClick={() => openModal("create")}>
                <Plus size={16} className="mr-2 inline" aria-hidden="true" />
                Create group
              </Button>
              <Button variant="secondary" onClick={() => openModal("join")}>
                <KeyRound size={16} className="mr-2 inline" aria-hidden="true" />
                Join with code
              </Button>
            </div>
          </section>
        ) : activeGroup ? (
          <>
            <GroupWorkspaceHeader
              role={currentRole}
              memberCount={activeGroup.members?.length || 0}
              weeklyHours={weeklyHours}
              groupXP={groupXP}
              inviteCode={activeGroup.inviteCode || ""}
              copiedCode={copiedCode}
              onCopyInvite={handleCopyInviteCode}
              onStudyNow={handleStudyNow}
              onEditGroup={() => setGroupSettingsOpen(true)}
              onRegenerateInvite={handleRegenerateInviteCode}
              onLeave={() => setShowLeaveConfirm(true)}
              onOpenCreateModal={() => openModal("create")}
              onOpenJoinModal={() => openModal("join")}
            />

            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
              <div className="min-w-0 lg:col-span-8">
                <InstagramGroupChat
                  groupId={getGroupId(activeGroup)}
                  groupName={activeGroup.name}
                  currentUser={currentUser}
                  heightClassName="h-[calc(100vh-210px)] min-h-[580px]"
                />
              </div>

              <aside className="flex flex-col gap-4 lg:col-span-4 lg:h-[calc(100vh-210px)] lg:min-h-[580px]">
                <SidebarChallengeCard
                  challenge={activeChallenge}
                  canManage={canManage}
                  onCreateChallenge={() => openModal("challenge")}
                  onEditChallenge={() => setEditChallengeOpen(true)}
                />
                <SidebarLivePresence presence={activePresence} />
                <SidebarLeaderboard
                  members={activeGroup.members || []}
                  currentUserId={currentUser?._id}
                  currentUserRole={currentRole}
                  onUpdateRole={handleUpdateRole}
                  onKick={handleKickMember}
                  busy={actionBusy}
                />
              </aside>
            </div>
          </>
        ) : null}

        {modal === "create" ? (
          <CreateGroupModal
            onClose={() => setModal(null)}
            onSubmit={handleCreateGroup}
          />
        ) : null}
        {modal === "join" ? (
          <JoinGroupModal
            onClose={() => setModal(null)}
            onSubmit={handleJoinGroup}
          />
        ) : null}
        {modal === "challenge" ? (
          <CreateChallengeModal
            onClose={() => setModal(null)}
            onSubmit={handleCreateChallenge}
          />
        ) : null}
        {isEditChallengeOpen && activeChallenge ? (
          <EditChallengeModal
            challenge={activeChallenge}
            onClose={() => setEditChallengeOpen(false)}
            onSubmit={handleUpdateChallenge}
            onEnd={handleEndChallenge}
          />
        ) : null}
        {isGroupSettingsOpen && activeGroup ? (
          <GroupSettingsModal
            group={activeGroup}
            canDisband={currentRole === "owner"}
            onClose={() => setGroupSettingsOpen(false)}
            onSubmit={handleUpdateGroupInfo}
            onRegenerate={handleRegenerateInviteCode}
            onDisband={handleDisbandGroup}
          />
        ) : null}
        <Modal
          isOpen={showLeaveConfirm}
          onClose={() => setShowLeaveConfirm(false)}
          title="Leave this group?"
        >
          <div className="space-y-6 text-center">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#F97316]/10 text-[#F97316]">
              <Users size={30} aria-hidden="true" />
            </span>
            <p className="text-sm leading-6 text-[#3B2F2F]">
              Your contributions stay with the group, but you will lose access
              until you rejoin.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Button
                variant="ghost"
                onClick={() => setShowLeaveConfirm(false)}
                className="sm:min-w-32"
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                onClick={handleLeaveGroup}
                className="sm:min-w-32"
              >
                Leave group
              </Button>
            </div>
          </div>
        </Modal>
      </div>
    </div>
  );
}

export default StudyGroups;
