// Second-layer validation (beyond HTML `required`): business rules shared by
// Register / NewReport / TeamManagement. Mirrors backend/middleware/validation.js.
export const EMAIL_RE = /^\S+@\S+\.\S+$/;
export const PHONE_RE = /^(\+91[\-\s]?)?[6-9]\d{9}$|^\+?[1-9]\d{6,14}$/;

export function cleanPhone(phone) {
  return String(phone || '').replace(/[\s\-()]/g, '');
}

export function validateName(name) {
  const v = String(name || '').trim();
  if (v.length < 2) return 'Name must be at least 2 characters';
  if (v.length > 100) return 'Name must be under 100 characters';
  return '';
}

export function validateEmail(email) {
  if (!EMAIL_RE.test(String(email || '').trim())) return 'Enter a valid email address';
  return '';
}

export function validatePhone(phone) {
  if (!PHONE_RE.test(cleanPhone(phone))) return 'Enter a valid mobile number (e.g. 10-digit Indian number)';
  return '';
}

export function validatePassword(password) {
  const p = String(password || '');
  if (p.length < 6) return 'Password must be at least 6 characters';
  if (!/[A-Za-z]/.test(p) || !/[0-9]/.test(p)) return 'Password must contain both letters and numbers';
  return '';
}

export function validateReport({ title, description, latitude, longitude, address }) {
  if (!title || String(title).trim().length < 5) return 'Title must be at least 5 characters';
  if (String(title).length > 200) return 'Title must be under 200 characters';
  if (!description || String(description).trim().length < 20)
    return 'Description must be at least 20 characters — what, where, who is affected?';
  const hasCoords = latitude !== '' && latitude !== undefined && longitude !== '' && longitude !== undefined;
  if (hasCoords) {
    const la = Number(latitude);
    const ln = Number(longitude);
    if (!Number.isFinite(la) || !Number.isFinite(ln) || la < -90 || la > 90 || ln < -180 || ln > 180)
      return 'Latitude must be -90..90 and longitude -180..180';
  } else if (!address || String(address).trim().length < 3) {
    return 'Give GPS coordinates or a detailed address (we auto-fill lat/lng offline)';
  }
  return '';
}

export function validateImages(files) {
  const allowed = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/jpg'];
  for (const f of files) {
    if (f.size > 5 * 1024 * 1024) return `"${f.name}" exceeds 5MB`;
    if (f.type && !allowed.includes(f.type)) return `"${f.name}" is not a supported image`;
  }
  if (files.length > 5) return 'Maximum 5 photos allowed';
  return '';
}

export function validateTeam({ teamName, contactNumber }) {
  if (!teamName || String(teamName).trim().length < 3) return 'Team name must be at least 3 characters';
  if (contactNumber && !PHONE_RE.test(cleanPhone(contactNumber))) return 'Team contact must be a valid mobile number';
  return '';
}
