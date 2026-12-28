// Second-layer validation (beyond basic "field required" input checks).
// This is the "one more validation" for the demo: business-rule validation that
// runs on the server even if the client-side checks are bypassed.
const { isValidGeo } = require('../utils/geocode');

const EMAIL_RE = /^\S+@\S+\.\S+$/;
// Indian 10-digit mobile (6-9 start) with optional +91/0, OR generic intl 7-15 digits
const PHONE_RE = /^(\+91[\-\s]?)?[6-9]\d{9}$|^\+?[1-9]\d{6,14}$/;
const VALID_ROLES = ['citizen', 'rescue', 'admin', 'government', 'mediator'];
const VALID_STATUS = ['pending', 'ai_analyzing', 'verified', 'assigned', 'in_progress', 'resolved', 'rejected'];

function validateRegister(req, res, next) {
  const { name, email, phone, password, role } = req.body || {};
  const errors = [];
  if (!name || String(name).trim().length < 2) errors.push('Name must be at least 2 characters');
  if (String(name || '').trim().length > 100) errors.push('Name must be under 100 characters');
  if (!email || !EMAIL_RE.test(String(email))) errors.push('Valid email address is required');
  if (!phone || !PHONE_RE.test(String(phone).replace(/[\s\-()]/g, '')))
    errors.push('Valid mobile number is required (e.g. 10-digit Indian number)');
  if (!password || String(password).length < 6)
    errors.push('Password must be at least 6 characters');
  else {
    // password-strength (second validation layer): require letters + a digit
    if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password))
      errors.push('Password must contain both letters and numbers');
  }
  if (role && !VALID_ROLES.includes(role)) errors.push(`Role must be one of: ${VALID_ROLES.join(', ')}`);
  if (errors.length) return res.status(400).json({ success: false, message: errors[0], errors });
  next();
}

function validateReport(req, res, next) {
  const { title, description, latitude, longitude, address } = req.body || {};
  const errors = [];
  if (!title || String(title).trim().length < 5)
    errors.push('Title must be at least 5 characters (be specific about the emergency)');
  if (String(title || '').length > 200) errors.push('Title must be under 200 characters');
  if (!description || String(description).trim().length < 20)
    errors.push('Description must be at least 20 characters — what, where, who is affected?');
  if (String(description || '').length > 5000) errors.push('Description must be under 5000 characters');
  const hasCoords = latitude !== undefined && latitude !== '' && longitude !== undefined && longitude !== '';
  if (hasCoords && !isValidGeo(latitude, longitude))
    errors.push('Latitude must be -90..90 and longitude -180..180');
  if (!hasCoords && (!address || String(address).trim().length < 3))
    errors.push('Provide either GPS coordinates or a detailed address (we auto-geocode offline)');
  // image business rule: max 5, enforced by multer, but double-check count field here
  if (errors.length) return res.status(400).json({ success: false, message: errors[0], errors });
  next();
}

function validateTeam(req, res, next) {
  const { teamName, contactNumber, location } = req.body || {};
  const errors = [];
  if (!teamName || String(teamName).trim().length < 3)
    errors.push('Team name must be at least 3 characters');
  if (contactNumber && !PHONE_RE.test(String(contactNumber).replace(/[\s\-()]/g, '')))
    errors.push('Team contact must be a valid mobile number');
  if (location && (location.lat !== undefined || location.lng !== undefined)) {
    const la = Number(location.lat);
    const ln = Number(location.lng);
    if ((location.lat !== '' && !Number.isFinite(la)) || (location.lng !== '' && !Number.isFinite(ln)))
      errors.push('Team latitude/longitude must be numbers');
  }
  if (errors.length) return res.status(400).json({ success: false, message: errors[0], errors });
  next();
}

function validateStatus(req, res, next) {
  const { status } = req.body || {};
  if (!VALID_STATUS.includes(status))
    return res.status(400).json({ success: false, message: `Status must be one of: ${VALID_STATUS.join(', ')}` });
  next();
}

module.exports = { validateRegister, validateReport, validateTeam, validateStatus, PHONE_RE, EMAIL_RE };
