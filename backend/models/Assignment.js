const mongoose = require('mongoose');

const assignmentSchema = new mongoose.Schema({
  reportId: { type: mongoose.Schema.Types.ObjectId, ref: 'EmergencyReport', required: true },
  teamId: { type: mongoose.Schema.Types.ObjectId, ref: 'RescueTeam', required: true },
  status: {
    type: String,
    enum: ['assigned', 'accepted', 'in_progress', 'completed', 'rejected'],
    default: 'assigned',
  },
  notes: { type: String },
  rescueImages: [{ type: String }],
  assignedAt: { type: Date, default: Date.now },
  completedAt: { type: Date },
});

module.exports = mongoose.model('Assignment', assignmentSchema);
