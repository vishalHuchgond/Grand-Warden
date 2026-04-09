const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  uid: { type: String, required: true, unique: true }, // Student/Warden ID
  password: { type: String, required: true },
  role: { type: String, enum: ['student', 'warden'], required: true },
  room: { type: String }, // For students
  contact: { type: String },
  blood: { type: String },
  isProfileLocked: { type: Boolean, default: false },
  lastLat: { type: Number },
  lastLng: { type: Number },
  lastSeen: { type: Date, default: Date.now },
  lastBattery: { type: Number },
  createdAt: { type: Date, default: Date.now }

});

userSchema.pre('save', async function() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.comparePassword = function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
