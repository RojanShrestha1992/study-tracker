import { useEffect } from 'react';
import useTimerStore from '../stores/timerStore.js';

function useTimerTicker() {
  const isActive = useTimerStore((state) => state.isActive);

  useEffect(() => {
    if (!isActive) return undefined;

    const tick = () => useTimerStore.getState().tick();
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') tick();
    };

    const interval = window.setInterval(tick, 1000);
    const timeout = window.setTimeout(tick, 0);

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', tick);
    window.addEventListener('pageshow', tick);

    return () => {
      window.clearInterval(interval);
      window.clearTimeout(timeout);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', tick);
      window.removeEventListener('pageshow', tick);
    };
  }, [isActive]);
}

export default useTimerTicker;
