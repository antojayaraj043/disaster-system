// SMS simulator — the demo has no real SMS gateway / API keys, so we SIMULATE
// sending an SMS to the user's mobile number. It feels real to the end user:
//  - generates a fake provider SID (SM...)
//  - logs a realistic line to the backend console
//  - returns the payload so controllers can store it inside a Notification
// Frontend renders these as green "SMS sent to +91..." cards.
const crypto = require('crypto');

function fakeSid() {
  return 'SM' + crypto.randomBytes(12).toString('hex').toUpperCase().slice(0, 30).padEnd(30, '0').slice(0, 30);
}

function sendSmsSimulation({ to, message }) {
  const sid = fakeSid();
  const masked = String(to || '').replace(/(\d{2})\d+(\d{2})/, '$1******$2');
  const line = `[SMS-SIM] to=${to || 'unknown'} (${masked}) sid=${sid} msg="${String(message || '').slice(0, 120)}"`;
  console.log(line);
  return { success: true, sid, to, simulated: true, loggedLine: line };
}

module.exports = { sendSmsSimulation };
