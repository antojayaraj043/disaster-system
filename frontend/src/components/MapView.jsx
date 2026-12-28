import { useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './MapView.css';

// Fully OFFLINE marker icons — inline SVG data-URIs, zero CDN requests.
// (Old code pulled marker PNGs from cdnjs/github, which breaks without internet.)
function svgPin(color) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="25" height="41" viewBox="0 0 25 41"><path d="M12.5 0C5.6 0 0 5.6 0 12.5c0 9.4 12.5 28.5 12.5 28.5S25 21.9 25 12.5C25 5.6 19.4 0 12.5 0z" fill="${color}"/><circle cx="12.5" cy="12.5" r="5.5" fill="white"/></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const markerIcons = {
  report: new L.Icon({ iconUrl: svgPin('#e74c3c'), iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34] }),
  rescue: new L.Icon({ iconUrl: svgPin('#2980b9'), iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34] }),
  default: new L.Icon({ iconUrl: svgPin('#f39c12'), iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34] }),
};

function MapUpdater({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (Array.isArray(center) && Number.isFinite(center[0]) && Number.isFinite(center[1])) {
      map.setView(center, zoom || map.getZoom());
    }
  }, [center, zoom, map]);
  return null;
}

function ClickHandler({ onMapClick }) {
  useMapEvents({
    click(e) {
      if (onMapClick) onMapClick({ lat: Number(e.latlng.lat.toFixed(6)), lng: Number(e.latlng.lng.toFixed(6)) });
    },
  });
  return null;
}

const INDIA_CENTER = [20.5937, 78.9629];

function MapView({
  markers = [],
  center,
  zoom = 5,
  height = '400px',
  onMapClick = null,
  showOfflineNote = true,
}) {
  const safeCenter = useMemo(() => {
    if (Array.isArray(center) && Number.isFinite(Number(center[0])) && Number.isFinite(Number(center[1]))) {
      return [Number(center[0]), Number(center[1])];
    }
    const valid = (markers || []).find((m) => Number.isFinite(Number(m.lat)) && Number.isFinite(Number(m.lng)));
    if (valid) return [Number(valid.lat), Number(valid.lng)];
    return INDIA_CENTER;
  }, [center, markers]);

  const safeMarkers = (markers || []).filter((m) => Number.isFinite(Number(m.lat)) && Number.isFinite(Number(m.lng)));
  const offline = typeof navigator !== 'undefined' && !navigator.onLine;

  return (
    <div className="map-view" style={{ height }}>
      {showOfflineNote && offline && (
        <div className="map-offline-note">Offline mode — showing last cached map. Pins &amp; selection still work.</div>
      )}
      {onMapClick && <div className="map-click-hint">Tip: click anywhere on the map to place the report pin.</div>}
      <MapContainer center={safeCenter} zoom={zoom} scrollWheelZoom className="map-container">
        {/* OSM tiles when online; Leaflet gracefully shows blank grid offline — pins still render. */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapUpdater center={safeCenter} zoom={zoom} />
        <ClickHandler onMapClick={onMapClick} />
        {safeMarkers.map((marker, index) => (
          <Marker
            key={marker.id || index}
            position={[Number(marker.lat), Number(marker.lng)]}
            icon={markerIcons[marker.type] || markerIcons.default}
          >
            {marker.popup && <Popup>{marker.popup}</Popup>}
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}

export default MapView;
