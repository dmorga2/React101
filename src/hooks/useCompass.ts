import { useCallback, useEffect, useState } from 'react';

// iOS Safari adds these non-standard members.
type IOSOrientationEvent = DeviceOrientationEvent & { webkitCompassHeading?: number; webkitCompassAccuracy?: number };
type OrientationCtor = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<'granted' | 'denied'> };

export type CompassStatus = 'idle' | 'active' | 'denied' | 'unsupported';

/**
 * Device compass heading (where the phone's top edge points), separate from GPS heading
 * (direction of travel, only reported while moving).
 * iOS 13+ requires requestPermission() from a user tap, so call enable() from a click handler.
 */
export function useCompass() {
  const [heading, setHeading] = useState<number | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [status, setStatus] = useState<CompassStatus>(() =>
    typeof window !== 'undefined' && 'DeviceOrientationEvent' in window ? 'idle' : 'unsupported',
  );

  useEffect(() => {
    if (status !== 'active') return;
    const onOrient = (e: Event) => {
      const ev = e as IOSOrientationEvent;
      if (typeof ev.webkitCompassHeading === 'number') {
        setHeading(ev.webkitCompassHeading);
        setAccuracy(ev.webkitCompassAccuracy ?? null);
      } else if (ev.absolute && ev.alpha != null) {
        setHeading((360 - ev.alpha) % 360);
      }
    };
    window.addEventListener('deviceorientationabsolute', onOrient);
    window.addEventListener('deviceorientation', onOrient);
    return () => {
      window.removeEventListener('deviceorientationabsolute', onOrient);
      window.removeEventListener('deviceorientation', onOrient);
    };
  }, [status]);

  const enable = useCallback(async () => {
    const Ctor = (window as unknown as { DeviceOrientationEvent?: OrientationCtor }).DeviceOrientationEvent;
    if (!Ctor) return setStatus('unsupported');
    if (typeof Ctor.requestPermission === 'function') {
      try {
        setStatus((await Ctor.requestPermission()) === 'granted' ? 'active' : 'denied');
      } catch {
        setStatus('denied');
      }
    } else {
      setStatus('active');
    }
  }, []);

  return { heading, accuracy, status, enable };
}
