const mongoose = require('mongoose');

const blockchainRecordSchema = new mongoose.Schema({
  reportId: { type: mongoose.Schema.Types.ObjectId, ref: 'EmergencyReport', required: true },
  index: { type: Number, required: true },
  timestamp: { type: Date, default: Date.now },
  data: { type: String, required: true },
  previousHash: { type: String, required: true },
  hash: { type: String, required: true },
});

module.exports = mongoose.model('BlockchainRecord', blockchainRecordSchema);
