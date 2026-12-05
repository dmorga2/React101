import { useEffect } from 'react';
import { Circle, CircleMarker, MapContainer, Polyline, TileLayer, useMap } from 'react-leaflet';
import type { TrackPoint } from '../lib/geo';

function FollowPosition({ point, follow }: { point: TrackPoint | null; follow: boolean }) {
  const map = useMap();
  useEffect(() => {
    if (point && follow) map.setView([point.lat, point.lon], Math.max(map.getZoom(), 16), { animate: true });
  }, [point, follow, map]);
  return null;
}

interface Props {
  current: TrackPoint | null;
  track: TrackPoint[];
  follow: boolean;
}

export function LiveMap({ current, track, follow }: Props) {
  const center: [number, number] = current ? [current.lat, current.lon] : [51.5074, -0.1278];
  return (
    <MapContainer center={center} zoom={current ? 16 : 5} className="map" zoomControl={false}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        maxZoom={19}
      />
      {track.length > 1 && (
        <Polyline positions={track.map((p) => [p.lat, p.lon] as [number, number])} pathOptions={{ color: '#f97316', weight: 4 }} />
      )}
      {current && (
        <>
          <Circle
            center={[current.lat, current.lon]}
            radius={current.accuracy}
            pathOptions={{ color: '#38bdf8', weight: 1, fillOpacity: 0.12 }}
          />
          <CircleMarker
            center={[current.lat, current.lon]}
            radius={8}
            pathOptions={{ color: '#fff', weight: 3, fillColor: '#0ea5e9', fillOpacity: 1 }}
          />
        </>
      )}
      <FollowPosition point={current} follow={follow} />
    </MapContainer>
  );
}
