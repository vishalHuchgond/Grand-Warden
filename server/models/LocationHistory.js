const mongoose = require('mongoose');

const locationHistorySchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  lat: { type: Number, required: true },
  lng: { type: Number, required: true },
  battery: { type: Number },
  timestamp: { type: Date, default: Date.now }
});

// Index for performance if history grows large
locationHistorySchema.index({ student: 1, timestamp: -1 });

module.exports = mongoose.model('LocationHistory', locationHistorySchema);
