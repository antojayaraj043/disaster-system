const mongoose = require('mongoose');

const aiResultSchema = new mongoose.Schema({
  reportId: { type: mongoose.Schema.Types.ObjectId, ref: 'EmergencyReport', required: true },
  disasterType: { type: String },
  severity: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
  },
  confidence: { type: Number },
  description: { type: String },
  recommendations: [{ type: String }],
  isDisaster: { type: Boolean },
  analyzedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('AIResult', aiResultSchema);
