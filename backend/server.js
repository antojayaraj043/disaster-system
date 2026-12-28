require('dotenv').config();
const express = require('express');
const cors = require('cors');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');
const connectDB = require('./config/db');

const authRoutes = require('./routes/auth');
const reportRoutes = require('./routes/reports');
const rescueRoutes = require('./routes/rescue');
const adminRoutes = require('./routes/admin');
const notificationRoutes = require('./routes/notifications');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    // localhost-first: works fully offline, no internet needed
    origin: ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:3000'],
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
  },
});

app.set('io', io);

app.use(cors({ origin: ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:3000'] }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/api/auth', authRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/rescue', rescueRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notifications', notificationRoutes);

app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'AI Powered Decentralized Disaster Response Network API',
    version: '2.0.0-demo',
    mode: global.__DB_OFFLINE ? 'offline-demo' : 'live',
    features: ['mock-AI (no key needed)', 'simulated SMS', 'offline geocode', 'mediator + citizen roles'],
  });
});

app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    status: 'ok',
    db: global.__DB_OFFLINE ? 'offline-demo' : 'connected',
    time: new Date().toISOString(),
  });
});

// Offline geocode helper — same deterministic algorithm as the frontend,
// so address -> lat/lng works with zero internet.
app.get('/api/geocode', (req, res) => {
  const { address } = req.query;
  if (!address) return res.status(400).json({ success: false, message: 'address query param required' });
  const { geocodeAddress } = require('./utils/geocode');
  const geo = geocodeAddress(address);
  if (!geo) return res.status(404).json({ success: false, message: 'Could not geocode address' });
  res.json({ success: true, ...geo });
});

io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  socket.on('join', (userId) => {
    if (userId) socket.join(`user:${userId}`);
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 5000;

(async () => {
  await connectDB();
  // Seed a few demo rescue teams on first boot so assignment + SMS demo works instantly.
  try {
    if (!global.__DB_OFFLINE) {
      const RescueTeam = require('./models/RescueTeam');
      const count = await RescueTeam.countDocuments();
      if (count === 0) {
        await RescueTeam.insertMany([
          {
            teamName: 'Chennai Flood Response Unit',
            specialization: 'flood',
            members: ['Arun Kumar', 'Priya S', 'Deepak R'],
            contactNumber: '+919876543210',
            location: { lat: 13.0827, lng: 80.2707, address: 'Chennai Central, Chennai' },
            status: 'available',
          },
          {
            teamName: 'Madurai Rapid Rescue Squad',
            specialization: 'earthquake',
            members: ['Karthik M', 'Divya R'],
            contactNumber: '+919876543211',
            location: { lat: 9.9252, lng: 78.1198, address: 'Madurai Junction, Madurai' },
            status: 'available',
          },
          {
            teamName: 'Coimbatore Fire & Safety Crew',
            specialization: 'fire',
            members: ['Suresh P', 'Anitha K', 'Vikram T'],
            contactNumber: '+919876543212',
            location: { lat: 11.0168, lng: 76.9558, address: 'Gandhipuram, Coimbatore' },
            status: 'available',
          },
        ]);
        console.log('Seeded 3 demo rescue teams');
      }
    }
  } catch (e) {
    console.warn('Team seed skipped:', e.message);
  }
  server.listen(PORT, () => {
    console.log(`Server running on port ${PORT} (http://localhost:${PORT})`);
    console.log('Frontend: http://localhost:5173 — fully usable offline on localhost, no AI keys needed.');
  });
})();
