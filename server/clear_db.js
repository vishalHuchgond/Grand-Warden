const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config();

// Load models
const User = require('./models/User');
const Notification = require('./models/Notification');
const Gatepass = require('./models/Gatepass');
const LocationHistory = require('./models/LocationHistory');

async function clearDB() {
  try {
    const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/grand_warden';
    await mongoose.connect(uri);
    console.log('Connected to MongoDB for clearing...');

    await User.deleteMany({});
    console.log('Cleared Users');

    await Notification.deleteMany({});
    console.log('Cleared Notifications');

    await Gatepass.deleteMany({});
    console.log('Cleared Gatepasses');

    await LocationHistory.deleteMany({});
    console.log('Cleared Location History');

    console.log('Database cleared successfully!');
  } catch (err) {
    console.error('Error clearing database:', err);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

clearDB();
