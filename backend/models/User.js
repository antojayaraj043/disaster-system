const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Invalid email address'],
  },
  // Mobile number — used for SMS-style rescue notifications (simulated, see utils/smsSimulator.js)
  phone: {
    type: String,
    required: true,
    trim: true,
    // Accepts 10-digit Indian numbers with optional +91 / 0 prefix, or generic 7-15 digit intl numbers
    match: [/^(\+91[\-\s]?)?[6-9]\d{9}$|^\+?[1-9]\d{6,14}$/, 'Invalid mobile number'],
  },
  password: { type: String, required: true },
  role: {
    type: String,
    enum: ['citizen', 'rescue', 'admin', 'government', 'mediator'],
    default: 'citizen',
  },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('User', userSchema);
