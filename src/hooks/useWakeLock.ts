import { useCallback, useEffect, useRef, useState } from 'react';

/** Keeps the screen on while tracking - web pages cannot track location with the screen locked. */
export function useWakeLock() {
  const supported = typeof navigator !== 'undefined' && 'wakeLock' in navigator;
  const [active, setActive] = useState(false);
  const wanted = useRef(false);
  const sentinel = useRef<WakeLockSentinel | null>(null);

  const acquire = useCallback(async () => {
    if (!supported) return;
    try {
      sentinel.current = await navigator.wakeLock.request('screen');
      setActive(true);
      sentinel.current.addEventListener('release', () => setActive(false));
    } catch {
      setActive(false);
    }
  }, [supported]);

  const toggle = useCallback(async () => {
    wanted.current = !wanted.current;
    if (wanted.current) await acquire();
    else {
      await sentinel.current?.release();
      sentinel.current = null;
    }
  }, [acquire]);

  // The lock is dropped whenever the page is hidden; re-take it on return.
  useEffect(() => {
    const onVis = () => {
      if (wanted.current && document.visibilityState === 'visible') void acquire();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [acquire]);

  return { supported, active, toggle };
}
