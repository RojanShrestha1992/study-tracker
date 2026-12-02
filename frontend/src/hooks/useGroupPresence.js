import { useEffect, useRef } from 'react';
import useUserStore from '../stores/userStore.js';
import { getSocket } from '../utils/socket.js';

function useGroupPresence({
  groupId,
  isActive,
  isPaused,
  mode,
  remainingSeconds,
  totalSeconds,
  subjectName,
}) {
  const user = useUserStore((state) => state.user);
  const activeRef = useRef(false);
  const isStudying = Boolean(
    groupId && isActive && !isPaused && mode === 'pomodoro',
  );

  useEffect(() => {
    if (!isStudying) {
      if (activeRef.current) {
        const socket = getSocket();
        socket?.emit('stop_studying_session', { groupId });
        activeRef.current = false;
      }
      return undefined;
    }

    const socket = getSocket();
    if (!socket) return undefined;
    if (!socket.connected) socket.connect();

    socket.emit('start_studying_session', {
      groupId,
      userId: user?._id || user?.id,
      username: user?.name || 'Member',
      avatar: user?.avatar || 'avatar1',
      subjectName: subjectName || 'Focus session',
      durationSeconds: totalSeconds,
    });
    activeRef.current = true;

    return () => {
      if (!activeRef.current) return;
      socket.emit('stop_studying_session', { groupId });
      activeRef.current = false;
    };
  }, [
    groupId,
    isStudying,
    subjectName,
    totalSeconds,
    user?._id,
    user?.id,
    user?.avatar,
    user?.name,
  ]);

  useEffect(() => {
    if (!isStudying || !activeRef.current) return;
    const socket = getSocket();
    socket?.emit('study_progress', { groupId, remainingSeconds });
  }, [groupId, isStudying, remainingSeconds]);
}

export default useGroupPresence;
