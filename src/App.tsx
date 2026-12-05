import { useEffect, useMemo, useState } from 'react';
import { CompassDial } from './components/CompassDial';
import { LiveMap } from './components/LiveMap';
import { Sparkline } from './components/Sparkline';
import { StatCard } from './components/StatCard';
import { useCompass } from './hooks/useCompass';
import { useGeolocation, type GeoStatus } from './hooks/useGeolocation';
import { useWakeLock } from './hooks/useWakeLock';
import { formatDuration, toCardinal, toGpx, trackDistance } from './lib/geo';

type Units = 'metric' | 'imperial';

const STATUS_TEXT: Record<GeoStatus, string> = {
  idle: 'Not tracking',
  requesting: 'Waiting for permission / first fix…',
  watching: 'Live',
  denied: 'Permission denied',
  unavailable: 'No signal',
  unsupported: 'Geolocation not supported',
  error: 'Error',
};

export default function App() {
  const geo = useGeolocation();
  const compass = useCompass();
  const wake = useWakeLock();
  const [follow, setFollow] = useState(true);
  const [units, setUnits] = useState<Units>(() => (localStorage.getItem('gps-dashboard.units') as Units) || 'metric');
  const [now, setNow] = useState(Date.now());

  useEffect(() => localStorage.setItem('gps-dashboard.units', units), [units]);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const imperial = units === 'imperial';
  const speedUnit = imperial ? 'mph' : 'km/h';
  const toSpeed = (ms: number) => ms * (imperial ? 2.236936 : 3.6);
  const distUnit = imperial ? 'mi' : 'km';
  const toDist = (m: number) => m / (imperial ? 1609.344 : 1000);
  const altUnit = imperial ? 'ft' : 'm';
  const toAlt = (m: number) => m * (imperial ? 3.28084 : 1);

  const { current, track } = geo;
  const distance = useMemo(() => trackDistance(track), [track]);
  const speeds = useMemo(() => track.map((p) => (p.speed ?? 0) * (imperial ? 2.236936 : 3.6)), [track, imperial]);
  const maxSpeed = speeds.length ? Math.max(...speeds) : 0;
  const elapsed = track.length > 1 ? track[track.length - 1].timestamp - track[0].timestamp : 0;
  const avgSpeed = elapsed > 0 ? toSpeed(distance / (elapsed / 1000)) : 0;
  const fixAge = current ? (now - current.timestamp) / 1000 : null;

  const exportGpx = () => {
    const blob = new Blob([toGpx(track)], { type: 'application/gpx+xml' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `track-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.gpx`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  const live = geo.status === 'watching' || geo.status === 'requesting';

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className={`dot dot-${geo.status}`} />
          <div>
            <h1>GPS Dashboard</h1>
            <div className="status">
              {STATUS_TEXT[geo.status]}
              {fixAge != null && live && ` · fix ${fixAge < 1 ? 'now' : `${Math.round(fixAge)}s ago`}`}
            </div>
          </div>
        </div>
        <div className="controls">
          {live ? (
            <button className="btn" onClick={geo.stop}>Stop GPS</button>
          ) : (
            <button className="btn btn-primary" onClick={geo.start}>Start GPS</button>
          )}
          <button
            className={`btn ${geo.recording ? 'btn-rec' : ''}`}
            onClick={() => {
              if (!live) geo.start();
              geo.setRecording(!geo.recording);
            }}
          >
            {geo.recording ? '■ Recording' : '● Record track'}
          </button>
        </div>
      </header>

      {geo.error && <div className="banner">{geo.error}</div>}

      <main className="grid">
        <section className="panel map-panel">
          <LiveMap current={current} track={track} follow={follow} />
          <label className="follow">
            <input type="checkbox" checked={follow} onChange={(e) => setFollow(e.target.checked)} /> Follow
          </label>
        </section>

        <section className="cards">
          <StatCard
            label="Latitude / Longitude"
            value={current ? `${current.lat.toFixed(6)}, ${current.lon.toFixed(6)}` : '—'}
            sub={current && (
              <button className="link" onClick={() => navigator.clipboard?.writeText(`${current.lat},${current.lon}`)}>Copy</button>
            )}
          />
          <StatCard
            label="Accuracy (±)"
            value={current ? Math.round(toAlt(current.accuracy)) : '—'}
            unit={altUnit}
            sub={current && (current.accuracy <= 10 ? 'Good GPS fix' : current.accuracy <= 50 ? 'Fair' : 'Poor – likely Wi-Fi/cell')}
          />
          <StatCard
            label="Speed"
            value={current?.speed != null ? toSpeed(current.speed).toFixed(1) : '—'}
            unit={speedUnit}
            sub={current?.speed == null && current ? 'Reported while moving' : undefined}
          />
          <StatCard
            label="Altitude"
            value={current?.altitude != null ? Math.round(toAlt(current.altitude)) : '—'}
            unit={altUnit}
            sub={current?.altitudeAccuracy != null ? `± ${Math.round(toAlt(current.altitudeAccuracy))} ${altUnit}` : undefined}
          />
          <StatCard
            label="GPS heading"
            value={current?.heading != null && !Number.isNaN(current.heading) ? `${Math.round(current.heading)}° ${toCardinal(current.heading)}` : '—'}
            sub="Direction of travel"
          />
          <StatCard label="Fixes received" value={geo.fixCount} sub={current ? new Date(current.timestamp).toLocaleTimeString() : undefined} />
        </section>

        <section className="panel side">
          <div className="compass-wrap">
            <CompassDial heading={compass.heading} label="Device compass" />
            {compass.status !== 'active' && (
              <button className="btn" onClick={compass.enable} disabled={compass.status === 'unsupported'}>
                {compass.status === 'denied' ? 'Compass denied' : compass.status === 'unsupported' ? 'No compass' : 'Enable compass'}
              </button>
            )}
            {compass.accuracy != null && compass.accuracy >= 0 && <div className="card-sub">± {Math.round(compass.accuracy)}°</div>}
          </div>

          <h2>Track</h2>
          <div className="track-stats">
            <StatCard label="Distance" value={toDist(distance).toFixed(2)} unit={distUnit} />
            <StatCard label="Duration" value={formatDuration(elapsed)} />
            <StatCard label="Avg speed" value={avgSpeed.toFixed(1)} unit={speedUnit} />
            <StatCard label="Max speed" value={maxSpeed.toFixed(1)} unit={speedUnit} />
          </div>
          <Sparkline values={speeds} />
          <div className="track-meta">{track.length} points stored on this device</div>

          <div className="actions">
            <button className="btn" onClick={exportGpx} disabled={track.length < 2}>Export GPX</button>
            <button className="btn" onClick={() => confirm('Clear the recorded track?') && geo.clearTrack()} disabled={!track.length}>Clear</button>
            <button className="btn" onClick={() => setUnits(imperial ? 'metric' : 'imperial')}>{imperial ? 'Imperial' : 'Metric'}</button>
            {wake.supported && (
              <button className={`btn ${wake.active ? 'btn-on' : ''}`} onClick={wake.toggle}>{wake.active ? 'Screen on ✓' : 'Keep screen on'}</button>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
