const mongoose = require('mongoose');

const rescueTeamSchema = new mongoose.Schema({
  teamName: { type: String, required: true },
  specialization: { type: String },
  members: [{ type: String }],
  contactNumber: { type: String },
  location: { lat: Number, lng: Number, address: String },
  status: {
    type: String,
    enum: ['available', 'busy', 'offline'],
    default: 'available',
  },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('RescueTeam', rescueTeamSchema);
