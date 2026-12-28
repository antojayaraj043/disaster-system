// Offline deterministic geocoder — works with NO internet.
// Same algorithm is mirrored in frontend/src/utils/geocode.js so both sides agree.
// It hashes the address string into a plausible lat/lng inside India, plus a few
// well-known city shortcuts so the demo feels real.

const CITY_SHORTCUTS = [
  { keys: ['chennai'], lat: 13.0827, lng: 80.2707 },
  { keys: ['madurai'], lat: 9.9252, lng: 78.1198 },
  { keys: ['coimbatore'], lat: 11.0168, lng: 76.9558 },
  { keys: ['trichy', 'tiruchirappalli'], lat: 10.7905, lng: 78.7047 },
  { keys: ['salem'], lat: 11.6643, lng: 78.146 },
  { keys: ['erode'], lat: 11.341, lng: 77.7172 },
  { keys: ['tirunelveli'], lat: 8.7139, lng: 77.7567 },
  { keys: ['vellore'], lat: 12.9165, lng: 79.1325 },
  { keys: ['bengaluru', 'bangalore'], lat: 12.9716, lng: 77.5946 },
  { keys: ['hyderabad'], lat: 17.385, lng: 78.4867 },
  { keys: ['mumbai', 'bombay'], lat: 19.076, lng: 72.8777 },
  { keys: ['delhi', 'new delhi'], lat: 28.6139, lng: 77.209 },
  { keys: ['kolkata', 'calcutta'], lat: 22.5726, lng: 88.3639 },
  { keys: ['kochi', 'cochin'], lat: 9.9312, lng: 76.2673 },
  { keys: ['pondicherry', 'puducherry'], lat: 11.9416, lng: 79.8083 },
];

function hashString(str) {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 4294967296 * (2097151 & h2) + (h1 >>> 0);
}

function geocodeAddress(address) {
  const normalized = String(address || '').trim().toLowerCase();
  if (!normalized) return null;
  for (const city of CITY_SHORTCUTS) {
    if (city.keys.some((k) => normalized.includes(k))) {
      // small deterministic jitter so same city + different street != identical pin
      const h = hashString(normalized);
      const jLat = ((h % 1000) / 1000 - 0.5) * 0.08;
      const jLng = ((Math.floor(h / 1024) % 1000) / 1000 - 0.5) * 0.08;
      return {
        lat: Number((city.lat + jLat).toFixed(6)),
        lng: Number((city.lng + jLng).toFixed(6)),
        label: address.trim(),
        simulated: true,
      };
    }
  }
  const h = hashString(normalized);
  // India bounding box approx: lat 8–33, lng 68–95 (use division, not >>, to stay unsigned)
  const lat = 8 + ((h % 100000) / 100000) * 25;
  const lng = 68 + ((Math.floor(h / 131072) % 100000) / 100000) * 27;
  return {
    lat: Number(lat.toFixed(6)),
    lng: Number(lng.toFixed(6)),
    label: address.trim(),
    simulated: true,
  };
}

function reverseGeocode(lat, lng) {
  const la = Number(lat);
  const ln = Number(lng);
  if (Number.isNaN(la) || Number.isNaN(ln)) return '';
  let best = null;
  let bestDist = Infinity;
  for (const city of CITY_SHORTCUTS) {
    const d = Math.hypot(city.lat - la, city.lng - ln);
    if (d < bestDist) {
      bestDist = d;
      best = city;
    }
  }
  if (best && bestDist < 1.5) {
    const name = best.keys[0].charAt(0).toUpperCase() + best.keys[0].slice(1);
    return `${la.toFixed(4)}, ${ln.toFixed(4)} near ${name} (simulated)`;
  }
  return `Lat ${la.toFixed(4)}, Lng ${ln.toFixed(4)} (simulated offline address)`;
}

function isValidGeo(lat, lng) {
  const la = Number(lat);
  const ln = Number(lng);
  return (
    Number.isFinite(la) && Number.isFinite(ln) && la >= -90 && la <= 90 && ln >= -180 && ln <= 180
  );
}

module.exports = { geocodeAddress, reverseGeocode, isValidGeo };
