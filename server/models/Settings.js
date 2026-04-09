const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema({
  fenceCenter: { 
    type: [Number], 
    default: [28.6139, 77.2090] 
  },
  fenceRadius: { 
    type: Number, 
    default: 500 
  },
  updatedBy: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User' 
  },
  updatedAt: { 
    type: Date, 
    default: Date.now 
  }
});

module.exports = mongoose.model('Settings', settingsSchema);
