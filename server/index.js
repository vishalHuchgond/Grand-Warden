const express = require('express');
const path = require('path');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

// Models
const User = require('./models/User');
const Notification = require('./models/Notification');
const Gatepass = require('./models/Gatepass');
const LocationHistory = require('./models/LocationHistory');
const Alert = require('./models/Alert');
const Settings = require('./models/Settings');


dotenv.config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST", "PATCH"]
  }
});

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../client/dist')));

// Database Connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/grand_warden')
  .then(async () => {
    console.log('Connected to MongoDB');
    // Initialize Settings if not exists
    const count = await Settings.countDocuments();
    if (count === 0) {
      await new Settings({}).save();
      console.log('Default system settings initialized.');
    }
  })

  .catch(err => console.error('MongoDB error:', err));

// Auth Middleware
const authenticate = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'Unauthorized' });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch (err) {
    res.status(403).json({ message: 'Invalid token' });
  }
};

// --- ROUTES ---

// Registration
app.post('/api/auth/register', async (req, res) => {
  const { name, uid, password, role, room, contact, blood } = req.body;
  try {
    const existingUser = await User.findOne({ uid });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }
    const user = new User({ name, uid, password, role, room, contact, blood });
    await user.save();
    const token = jwt.sign({ id: user._id, role: user.role, name: user.name }, process.env.JWT_SECRET);
    res.status(201).json({ token, role: user.role, name: user.name, user });
  } catch (err) {
    console.error("Registration error:", err);
    res.status(500).json({ message: 'Registration failed' });
  }
});

// Login
app.post('/api/auth/login', async (req, res) => {
  const { uid, password } = req.body;
  try {
    const user = await User.findOne({ uid });
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    const token = jwt.sign({ id: user._id, role: user.role, name: user.name }, process.env.JWT_SECRET);
    res.json({ token, role: user.role, name: user.name, user });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Broadcast Notifications
app.get('/api/notifications', async (req, res) => {
  const notifications = await Notification.find().sort({ timestamp: -1 }).limit(10);
  res.json(notifications);
});

app.delete('/api/notifications/:id', authenticate, async (req, res) => {
  if (req.user.role !== 'warden') return res.status(403).json({ message: 'Forbidden' });
  await Notification.findByIdAndDelete(req.params.id);
  res.json({ message: 'Notification deleted' });
});

app.post('/api/notifications', async (req, res) => {
  const { message, day, time } = req.body;
  const notif = new Notification({ message, day, time });
  await notif.save();
  io.emit('new-notification', notif);
  res.json(notif);
});

// Gatepass Management
app.get('/api/gatepasses', authenticate, async (req, res) => {
  const filter = req.user.role === 'warden' ? {} : { student: req.user.id };
  const passes = await Gatepass.find(filter).populate('student', 'name room').sort({ createdAt: -1 });
  res.json(passes);
});

app.post('/api/gatepasses', authenticate, async (req, res) => {
  const pass = new Gatepass({ ...req.body, student: req.user.id });
  await pass.save();
  res.json(pass);
});

app.patch('/api/gatepasses/:id', authenticate, async (req, res) => {
  if (req.user.role !== 'warden') {
    console.log("Forbidden: User role is", req.user.role);
    return res.status(403).json({ message: 'Forbidden' });
  }
  try {
    const pass = await Gatepass.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
    res.json(pass);
  } catch (err) {
    res.status(500).json({ message: 'Update failed' });
  }
});

// User Management
app.get('/api/users', authenticate, async (req, res) => {
  if (req.user.role !== 'warden') return res.status(403).json({ message: 'Forbidden' });
  const roleFilter = req.query.role || 'student';
  const users = await User.find({ role: roleFilter }).select('-password');
  res.json(users);
});

app.patch('/api/users/:id', authenticate, async (req, res) => {
  // Permission: Warden can update anyone, Student can only update themselves
  if (req.user.role !== 'warden' && req.user.id !== req.params.id) {
    return res.status(403).json({ message: 'Forbidden' });
  }

  try {
    const user = await User.findByIdAndUpdate(req.params.id, req.body, { new: true }).select('-password');
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: 'Update failed' });
  }
});

app.delete('/api/users/:id', authenticate, async (req, res) => {
  if (req.user.role !== 'warden') return res.status(403).json({ message: 'Forbidden' });
  await User.findByIdAndDelete(req.params.id);
  res.json({ message: 'User deleted' });
});

// --- SETTINGS ---
app.get('/api/settings', async (req, res) => {
  try {
    const settings = await Settings.findOne();
    res.json(settings);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch settings' });
  }
});

app.patch('/api/settings', authenticate, async (req, res) => {
  if (req.user.role !== 'warden') return res.status(403).json({ message: 'Forbidden' });
  try {
    const { fenceCenter, fenceRadius } = req.body;
    const settings = await Settings.findOneAndUpdate(
      {},
      { fenceCenter, fenceRadius, updatedBy: req.user.id, updatedAt: Date.now() },
      { new: true, upsert: true }
    );
    res.json(settings);
  } catch (err) {
    res.status(500).json({ message: 'Failed to update settings' });
  }
});

app.get('/api/alerts', authenticate, async (req, res) => {

  const alerts = await Alert.find().sort({ timestamp: -1 }).limit(50);
  res.json(alerts);
});

// Serve frontend SPA for all non-API routes
app.get(/.*/, (req, res) => {
  res.sendFile(path.join(__dirname, '../client/dist/index.html'));
});

// In-memory tracking for sockets and location history
const lastSavedLocation = new Map(); // studentId -> lastSavedTime
const socketToUser = new Map(); // socket.id -> { id, name }

// Socket.io
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  socket.on('register', (data) => {
    socketToUser.set(socket.id, { id: data.studentId, name: data.studentName });
    console.log(`Socket registered: ${socket.id} to student ${data.studentName}`);
  });


  socket.on('location-update', async (data) => {
    // 1. Broadcast live to Warden
    io.emit('student-position-sync', data);

    // 2. Persistent Update on User Model
    try {
      await User.findByIdAndUpdate(data.studentId, {
        lastLat: data.lat,
        lastLng: data.lng,
        lastBattery: data.battery,
        lastSeen: new Date()
      });
    } catch (err) {
      console.error("Failed to update user last location:", err);
    }

    // 3. Throttle DB saving (every 10 minutes)

    const now = Date.now();
    const lastSaved = lastSavedLocation.get(data.studentId) || 0;
    const TEN_MINUTES = 10 * 60 * 1000;

    if (now - lastSaved >= TEN_MINUTES) {
      try {
        const history = new LocationHistory({
          student: data.studentId,
          lat: data.lat,
          lng: data.lng,
          battery: data.battery
        });
        await history.save();
        lastSavedLocation.set(data.studentId, now);
        console.log(`Saved history for student: ${data.studentId}`);
      } catch (err) {
        console.error("Error saving location history:", err);
      }
    }
  });

  socket.on('sos-triggered', async (data) => {
    // 1. Save to DB for history
    try {
      const alert = new Alert({
        student: data.studentId,
        studentName: data.studentName,
        type: 'sos',
        message: 'SOS Triggered - Emergency Alert',
        status: 'critical'
      });
      await alert.save();
      // 2. Broadcast live
      io.emit('new-sos', { ...data, timestamp: new Date(), _id: alert._id });
    } catch (err) {
      console.error("Failed to log SOS alert");
    }
  });

  socket.on('sos-terminated', async (data) => {
    try {
      const alert = new Alert({
        student: data.studentId,
        studentName: data.studentName,
        type: 'sos_resolved',
        message: 'SOS Terminated - Situation Resolved',
        status: 'info'
      });
      await alert.save();
      io.emit('new-sos', { ...data, type: 'sos_resolved', timestamp: new Date(), _id: alert._id });
    } catch (err) {
      console.error("Failed to log SOS termination");
    }
  });

  socket.on('disconnect', async () => {
    console.log('Client disconnected:', socket.id);
    const userData = socketToUser.get(socket.id);
    if (userData) {
      try {
        const alert = new Alert({
          student: userData.id,
          studentName: userData.name,
          type: 'disconnect',
          message: 'Device Disconnected - Tracking Lost',
          status: 'warning'
        });
        await alert.save();
        io.emit('new-sos', { studentId: userData.id, studentName: userData.name, type: 'disconnect', timestamp: new Date(), _id: alert._id });
        socketToUser.delete(socket.id);
      } catch (err) {
        console.error("Failed to log disconnect alert");
      }
    }
  });

});

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') {
    console.error('CRITICAL: Port 5000 is already in use by another program.');
    console.error('The "Grand Warden" app is already running in the background.');
    console.error('Please close other terminal windows or refresh your browser.');
    process.exit(1);
  }
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
