const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  message: { type: String, required: true },
  type: {
    type: String,
    enum: ['info', 'warning', 'success', 'error'],
    default: 'info',
  },
  read: { type: Boolean, default: false },
  // --- Demo SMS / rescue-contact simulation (no real SMS gateway, see utils/smsSimulator.js) ---
  phone: { type: String, default: '' }, // recipient mobile number the SMS was "sent" to
  channel: { type: String, enum: ['inapp', 'sms', 'both'], default: 'inapp' },
  smsSid: { type: String, default: '' }, // fake provider SID like SMxxxxxxxxxxxxxxxx
  relatedReport: { type: mongoose.Schema.Types.ObjectId, ref: 'EmergencyReport' },
  teamName: { type: String, default: '' },
  teamContact: { type: String, default: '' },
  teamMembers: [{ type: String }],
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Notification', notificationSchema);
