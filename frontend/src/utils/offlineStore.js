// Offline demo store — when the backend/MongoDB is unreachable (or the user is
// fully offline on localhost), the app keeps working with localStorage data so
// "something is happening" BTS. All AI/SMS/geocode are simulated locally.
const KEYS = {
  reports: 'disasternet_demo_reports',
  notifications: 'disasternet_demo_notifications',
  teams: 'disasternet_demo_teams',
};

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch { /* storage full — ignore in demo */ }
}

export function getDemoTeams() {
  let teams = read(KEYS.teams, null);
  if (!teams) {
    teams = [
      { _id: 'demo-team-1', teamName: 'Chennai Flood Response Unit', specialization: 'flood', members: ['Arun Kumar', 'Priya S', 'Deepak R'], contactNumber: '+919876543210', location: { lat: 13.0827, lng: 80.2707, address: 'Chennai Central' }, status: 'available' },
      { _id: 'demo-team-2', teamName: 'Madurai Rapid Rescue Squad', specialization: 'earthquake', members: ['Karthik M', 'Divya R'], contactNumber: '+919876543211', location: { lat: 9.9252, lng: 78.1198, address: 'Madurai Junction' }, status: 'available' },
      { _id: 'demo-team-3', teamName: 'Coimbatore Fire & Safety Crew', specialization: 'fire', members: ['Suresh P', 'Anitha K'], contactNumber: '+919876543212', location: { lat: 11.0168, lng: 76.9558, address: 'Gandhipuram' }, status: 'available' },
    ];
    write(KEYS.teams, teams);
  }
  return teams;
}

export function getDemoReports() {
  return read(KEYS.reports, []);
}

export function saveDemoReport(report) {
  const all = getDemoReports();
  all.unshift(report);
  write(KEYS.reports, all);
  return report;
}

export function updateDemoReport(id, patch) {
  const all = getDemoReports().map((r) => (r._id === id ? { ...r, ...patch } : r));
  write(KEYS.reports, all);
}

export function getDemoNotifications() {
  return read(KEYS.notifications, []);
}

export function pushDemoNotification(n) {
  const all = getDemoNotifications();
  all.unshift({ _id: `demo-n-${Date.now()}`, createdAt: new Date().toISOString(), read: false, channel: 'both', ...n });
  write(KEYS.notifications, all.slice(0, 50));
  return all[0];
}

export function markDemoNotificationsRead() {
  write(KEYS.notifications, getDemoNotifications().map((n) => ({ ...n, read: true })));
}

export function isOfflineError(err) {
  return !navigator.onLine || !err?.response;
}
