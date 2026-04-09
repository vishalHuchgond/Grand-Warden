const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  studentName: String,
  type: { type: String, enum: ['sos', 'zone', 'connectivity'], required: true },
  message: { type: String, required: true },
  status: { type: String, enum: ['critical', 'warning', 'info'], default: 'info' },
  timestamp: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Alert', alertSchema);
