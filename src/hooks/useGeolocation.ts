import { useCallback, useEffect, useRef, useState } from 'react';
import { fromPosition, haversine, type TrackPoint } from '../lib/geo';

const STORAGE_KEY = 'gps-dashboard.track.v1';
/** Fixes worse than this (metres) are shown live but not added to the recorded track. */
const MAX_TRACK_ACCURACY_M = 50;
/** Minimum movement before a new track point is stored, to stop GPS jitter inflating distance. */
const MIN_STEP_M = 5;

export type GeoStatus = 'idle' | 'requesting' | 'watching' | 'denied' | 'unavailable' | 'unsupported' | 'error';

function loadTrack(): TrackPoint[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as TrackPoint[]) : [];
  } catch {
    return [];
  }
}

export function useGeolocation() {
  const [status, setStatus] = useState<GeoStatus>(() => ('geolocation' in navigator ? 'idle' : 'unsupported'));
  const [error, setError] = useState<string | null>(null);
  const [current, setCurrent] = useState<TrackPoint | null>(null);
  const [track, setTrack] = useState<TrackPoint[]>(loadTrack);
  const [recording, setRecording] = useState(false);
  const [fixCount, setFixCount] = useState(0);
  const watchId = useRef<number | null>(null);
  const recordingRef = useRef(recording);
  recordingRef.current = recording;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(track));
    } catch {
      /* storage full or disabled (e.g. private browsing) - ignore */
    }
  }, [track]);

  const stop = useCallback(() => {
    if (watchId.current != null) navigator.geolocation.clearWatch(watchId.current);
    watchId.current = null;
    setStatus((s) => (s === 'watching' || s === 'requesting' ? 'idle' : s));
  }, []);

  const start = useCallback(() => {
    if (!('geolocation' in navigator)) return setStatus('unsupported');
    if (!window.isSecureContext) {
      setStatus('error');
      setError('Location needs HTTPS (or localhost). Open the dashboard over https://.');
      return;
    }
    if (watchId.current != null) return;
    setStatus('requesting');
    setError(null);
    watchId.current = navigator.geolocation.watchPosition(
      (pos) => {
        const point = fromPosition(pos);
        setStatus('watching');
        setError(null);
        setCurrent(point);
        setFixCount((n) => n + 1);
        if (!recordingRef.current || point.accuracy > MAX_TRACK_ACCURACY_M) return;
        setTrack((prev) => {
          const last = prev[prev.length - 1];
          if (!last) return [point];
          const step = haversine(last, point);
          if (step < Math.max(MIN_STEP_M, point.accuracy * 0.5)) return prev;
          // Some fixes carry no speed; derive it from the distance and time since the last point.
          const dt = (point.timestamp - last.timestamp) / 1000;
          const speed = point.speed ?? (dt > 0 ? step / dt : null);
          return [...prev, { ...point, speed }];
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setStatus('denied');
          setError('Location permission denied. On iPhone: Settings → Privacy & Security → Location Services → Safari Websites → "While Using", and allow Precise Location.');
          if (watchId.current != null) navigator.geolocation.clearWatch(watchId.current);
          watchId.current = null;
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          setStatus('unavailable');
          setError('Position unavailable - try moving to open sky.');
        } else {
          // TIMEOUT: watchPosition keeps trying, so just surface it.
          setError('Waiting for a GPS fix…');
        }
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 20_000 },
    );
  }, []);

  useEffect(() => stop, [stop]);

  const clearTrack = useCallback(() => setTrack([]), []);

  return { status, error, current, track, recording, setRecording, start, stop, clearTrack, fixCount };
}
