const mongoose = require('mongoose');

const emergencyReportSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  images: [{ type: String }],
  location: {
    type: { type: String },
    coordinates: { lat: Number, lng: Number },
    address: String,
  },
  status: {
    type: String,
    enum: ['pending', 'ai_analyzing', 'verified', 'assigned', 'in_progress', 'resolved', 'rejected'],
    default: 'pending',
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium',
  },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('EmergencyReport', emergencyReportSchema);
