
/*!
 * LokSafar Punjab Backend - Complete Single File Implementation
 * Real-time Bus Tracking System for Rural Punjab Villages
 * 
 * Features:
 * - Real-time bus tracking with GPS updates
 * - Live passenger count monitoring
 * - QR-based ticket booking system
 * - Multilingual AI chatbot (English/Hindi/Punjabi)
 * - SMS notifications and ETA alerts
 * - Emergency SOS alert system
 * - Heritage route management
 * - Driver dashboard for trip management
 * 
 * Tech Stack: Node.js, Express, MongoDB, Socket.IO, Twilio, OpenAI
 * Author: LokSafar Team
 * Created for: Smart India Hackathon 2025
 */

// ============================================================================
// DEPENDENCIES AND IMPORTS
// ============================================================================

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const dotenv = require('dotenv');
const { Server } = require('socket.io');
const http = require('http');
const bcryptjs = require('bcryptjs');
const jwt = require('jsonwebtoken');
const twilio = require('twilio');
const axios = require('axios');
const QRCode = require('qrcode');
const { v4: uuidv4 } = require('uuid');
const geolib = require('geolib');
const moment = require('moment');

// Load environment variables
dotenv.config();

// ============================================================================
// EXPRESS APP AND SERVER SETUP
// ============================================================================

const app = express();
const server = http.createServer(app);

// Socket.IO setup for real-time features
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || "https://loksafar-official.netlify.app",
    methods: ["GET", "POST", "PUT", "DELETE"]
  }
});

// ============================================================================
// MIDDLEWARE CONFIGURATION
// ============================================================================

// Security and CORS
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Make io accessible in routes
app.set('io', io);

// ============================================================================
// DATABASE CONNECTION
// ============================================================================

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/loksafar', {
  useNewUrlParser: true,
  useUnifiedTopology: true
}).then(() => {
  console.log('✅ Connected to MongoDB');
}).catch((error) => {
  console.error('❌ MongoDB connection error:', error);
});

// ============================================================================
// DATABASE MODELS/SCHEMAS
// ============================================================================

// Route Schema with stops and heritage information
const stopSchema = new mongoose.Schema({
  stopId: { type: String, required: true },
  name: { type: String, required: true },
  location: {
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true }
  },
  isHeritageStop: { type: Boolean, default: false },
  description: String,
  estimatedTime: Number // in minutes from start
});

const routeSchema = new mongoose.Schema({
  routeName: { type: String, required: true },
  routeNumber: { type: String, required: true, unique: true },
  isHeritageRoute: { type: Boolean, default: false },
  heritageDescription: String,
  stops: [stopSchema],
  totalDistance: Number, // in km
  estimatedDuration: Number, // in minutes
  fare: { type: Number, required: true },
  operatingHours: {
    start: String, // "06:00"
    end: String    // "22:00"
  },
  frequency: Number, // in minutes
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

const Route = mongoose.model('Route', routeSchema);

// Bus Schema with real-time location and status
const busSchema = new mongoose.Schema({
  busNumber: { type: String, required: true, unique: true },
  routeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Route', required: true },
  driverId: { type: mongoose.Schema.Types.ObjectId, ref: 'Driver', required: true },
  currentLocation: {
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    lastUpdated: { type: Date, default: Date.now }
  },
  capacity: { type: Number, required: true, default: 40 },
  currentPassengerCount: { type: Number, default: 0 },
  status: {
    type: String,
    enum: ['active', 'inactive', 'maintenance', 'emergency'],
    default: 'inactive'
  },
  nextStopId: String,
  estimatedArrival: Date
}, { timestamps: true });

const Bus = mongoose.model('Bus', busSchema);

// Driver Schema
const driverSchema = new mongoose.Schema({
  driverId: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  phone: { type: String, required: true, unique: true },
  email: String,
  licenseNumber: { type: String, required: true, unique: true },
  currentBusId: { type: mongoose.Schema.Types.ObjectId, ref: 'Bus' },
  status: {
    type: String,
    enum: ['on-duty', 'off-duty', 'break'],
    default: 'off-duty'
  },
  currentLocation: {
    latitude: Number,
    longitude: Number,
    lastUpdated: Date
  }
}, { timestamps: true });

const Driver = mongoose.model('Driver', driverSchema);

// Passenger Schema with preferences and frequent routes
const passengerSchema = new mongoose.Schema({
  phone: { type: String, required: true, unique: true },
  name: String,
  email: String,
  preferredLanguage: {
    type: String,
    enum: ['english', 'hindi', 'punjabi'],
    default: 'english'
  },
  frequentRoutes: [{
    routeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Route' },
    count: { type: Number, default: 0 }
  }],
  alertPreferences: {
    smsAlerts: { type: Boolean, default: true },
    emailAlerts: { type: Boolean, default: false }
  },
  totalTrips: { type: Number, default: 0 }
}, { timestamps: true });

const Passenger = mongoose.model('Passenger', passengerSchema);

// Ticket Schema with QR code generation
const ticketSchema = new mongoose.Schema({
  ticketId: { type: String, required: true, unique: true },
  passengerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Passenger' },
  routeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Route', required: true },
  busId: { type: mongoose.Schema.Types.ObjectId, ref: 'Bus' },
  fromStop: {
    stopId: String,
    name: String
  },
  toStop: {
    stopId: String,
    name: String
  },
  fare: { type: Number, required: true },
  qrCode: String,
  status: {
    type: String,
    enum: ['booked', 'used', 'expired', 'cancelled'],
    default: 'booked'
  },
  bookingTime: { type: Date, default: Date.now },
  validUntil: { type: Date, required: true }
}, { timestamps: true });

const Ticket = mongoose.model('Ticket', ticketSchema);

// SOS Alert Schema for emergency situations
const sosSchema = new mongoose.Schema({
  alertId: { type: String, required: true, unique: true },
  busId: { type: mongoose.Schema.Types.ObjectId, ref: 'Bus' },
  driverId: { type: mongoose.Schema.Types.ObjectId, ref: 'Driver' },
  passengerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Passenger' },
  alertType: {
    type: String,
    enum: ['medical', 'accident', 'breakdown', 'security', 'other'],
    required: true
  },
  location: {
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true }
  },
  description: String,
  status: {
    type: String,
    enum: ['active', 'resolved', 'in-progress'],
    default: 'active'
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium'
  },
  responderId: String,
  responseTime: Date,
  resolutionTime: Date
}, { timestamps: true });

const SOS = mongoose.model('SOS', sosSchema);

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

// Geo utility functions for distance and ETA calculations
const GeoUtils = {
  // Calculate distance between two points in meters
  calculateDistance: (point1, point2) => {
    return geolib.getDistance(
      { latitude: point1.lat, longitude: point1.lng },
      { latitude: point2.lat, longitude: point2.lng }
    );
  },

  // Calculate ETA based on distance (simplified)
  calculateETA: (distanceInMeters, averageSpeedKmh = 40) => {
    const distanceInKm = distanceInMeters / 1000;
    const timeInHours = distanceInKm / averageSpeedKmh;
    const timeInMinutes = Math.ceil(timeInHours * 60);

    const eta = new Date();
    eta.setMinutes(eta.getMinutes() + timeInMinutes);
    return eta;
  },

  // Find nearest stop to a location
  findNearestStop: (location, stops) => {
    let nearestStop = null;
    let minDistance = Infinity;

    stops.forEach(stop => {
      const distance = GeoUtils.calculateDistance(
        location,
        { lat: stop.location.latitude, lng: stop.location.longitude }
      );

      if (distance < minDistance) {
        minDistance = distance;
        nearestStop = { ...stop.toObject(), distance };
      }
    });

    return nearestStop;
  }
};

// ============================================================================
// TWILIO SMS SERVICE SETUP
// ============================================================================

// Initialize Twilio client for SMS notifications
const twilioClient = process.env.TWILIO_ACCOUNT_SID ? twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
) : null;

const twilioNumber = process.env.TWILIO_PHONE_NUMBER;

// SMS templates for different languages
const smsTemplates = {
  eta: {
    english: (busNumber, stopName, eta) => 
      `🚍 LokSafar Update: Bus ${busNumber} will arrive at ${stopName} in ${eta} minutes. Track live: loksafar.app`,
    hindi: (busNumber, stopName, eta) => 
      `🚍 लोकसफर अपडेट: बस ${busNumber} ${eta} मिनट में ${stopName} पहुंचेगी। लाइव ट्रैक करें: loksafar.app`,
    punjabi: (busNumber, stopName, eta) => 
      `🚍 ਲੋਕਸਫਰ ਅੱਪਡੇਟ: ਬੱਸ ${busNumber} ${eta} ਮਿੰਟਾਂ ਵਿੱਚ ${stopName} ਪਹੁੰਚੇਗੀ। ਲਾਈਵ ਟਰੈਕ ਕਰੋ: loksafar.app`
  },
  sos: {
    english: (busNumber, location) => 
      `🚨 EMERGENCY: SOS alert from Bus ${busNumber} near ${location}. Authorities notified. Call 112 if needed.`,
    hindi: (busNumber, location) => 
      `🚨 आपातकाल: बस ${busNumber} से SOS अलर्ट ${location} के पास। अधिकारियों को सूचित किया गया।`,
    punjabi: (busNumber, location) => 
      `🚨 ਐਮਰਜੈਂਸੀ: ਬੱਸ ${busNumber} ਤੋਂ SOS ਅਲਰਟ ${location} ਕੋਲ। ਅਧਿਕਾਰੀਆਂ ਨੂੰ ਸੂਚਨਾ ਦਿੱਤੀ ਗਈ।`
  }
};

// ============================================================================
// OPENAI CHATBOT CONFIGURATION
// ============================================================================

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const OPENAI_URL = 'https://api.openai.com/v1/chat/completions';

// System prompts for multilingual AI chatbot
const systemPrompts = {
  english: `You are LokSafar AI Assistant for Punjab rural bus transport. Help users with:
  - Route information and schedules
  - Bus timings and live tracking
  - Ticket booking guidance
  - Heritage route information
  - Emergency assistance
  Keep responses concise and helpful.`,

  hindi: `आप पंजाब ग्रामीण बस परिवहन के लिए लोकसफर AI सहायक हैं। उपयोगकर्ताओं की मदद करें:
  - मार्ग की जानकारी और समय सारणी
  - बस का समय और लाइव ट्रैकिंग
  - टिकट बुकिंग मार्गदर्शन
  - विरासत मार्ग की जानकारी
  उत्तर संक्षिप्त और सहायक रखें।`,

  punjabi: `ਤੁਸੀਂ ਪੰਜਾਬ ਦੇ ਦਿਹਾਤੀ ਬੱਸ ਟਰਾਂਸਪੋਰਟ ਲਈ ਲੋਕਸਫਰ AI ਸਹਾਇਕ ਹੋ। ਉਪਭੋਗਤਾਵਾਂ ਦੀ ਮਦਦ ਕਰੋ:
  - ਰੂਟ ਦੀ ਜਾਣਕਾਰੀ ਅਤੇ ਸਮਾਂ ਸਾਰਣੀ
  - ਬੱਸ ਦਾ ਸਮਾਂ ਅਤੇ ਲਾਈਵ ਟਰੈਕਿੰਗ
  ਜਵਾਬ ਸੰਖੇਪ ਅਤੇ ਮਦਦਗਾਰ ਰੱਖੋ।`
};

// ============================================================================
// SOCKET.IO REAL-TIME EVENT HANDLERS
// ============================================================================

io.on('connection', (socket) => {
  console.log('📱 Client connected:', socket.id);

  // Join room for specific route updates
  socket.on('join-route', (routeId) => {
    socket.join(`route-${routeId}`);
    console.log(`🚍 Client ${socket.id} joined route ${routeId}`);
  });

  // Driver location updates from driver app
  socket.on('driver-location-update', (data) => {
    socket.to(`route-${data.routeId}`).emit('bus-location-update', data);
  });

  // Passenger count updates from driver app
  socket.on('passenger-count-update', (data) => {
    socket.to(`route-${data.routeId}`).emit('passenger-count-update', data);
  });

  // Emergency SOS broadcasts
  socket.on('emergency-alert', (data) => {
    socket.broadcast.emit('emergency-alert', data);
  });

  socket.on('disconnect', () => {
    console.log('📱 Client disconnected:', socket.id);
  });
});

// ============================================================================
// API ROUTES - SYSTEM HEALTH
// ============================================================================

// Health check endpoint for monitoring
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'healthy',
    service: 'LokSafar Punjab Backend',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// Get system statistics for dashboard
app.get('/api/system/stats', async (req, res) => {
  try {
    const [totalBuses, activeBuses, totalRoutes, totalPassengers] = await Promise.all([
      Bus.countDocuments(),
      Bus.countDocuments({ status: 'active' }),
      Route.countDocuments({ isActive: true }),
      Passenger.countDocuments()
    ]);

    const currentPassengers = await Bus.aggregate([
      { $group: { _id: null, total: { $sum: '$currentPassengerCount' } } }
    ]);

    res.json({
      activeRoutes: totalRoutes,
      livePassengers: currentPassengers[0]?.total || 0,
      heritageRoutes: await Route.countDocuments({ isHeritageRoute: true }),
      systemHealth: '99.8%', // This would be calculated from actual metrics
      totalBuses,
      activeBuses
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// API ROUTES - BUS TRACKING AND MANAGEMENT
// ============================================================================

// Get all active buses with real-time data
app.get('/api/buses', async (req, res) => {
  try {
    const buses = await Bus.find({ status: 'active' })
      .populate('routeId', 'routeName routeNumber')
      .populate('driverId', 'name phone');
    res.json(buses);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get buses by specific route for real-time tracking
app.get('/api/buses/route/:routeId', async (req, res) => {
  try {
    const buses = await Bus.find({ 
      routeId: req.params.routeId, 
      status: 'active' 
    })
    .populate('driverId', 'name phone')
    .populate('routeId', 'routeName stops');

    res.json(buses);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update bus location (called by driver app with GPS data)
app.put('/api/buses/:busId/location', async (req, res) => {
  try {
    const { latitude, longitude } = req.body;
    const bus = await Bus.findById(req.params.busId).populate('routeId');

    if (!bus) {
      return res.status(404).json({ error: 'Bus not found' });
    }

    // Update bus location with timestamp
    bus.currentLocation = {
      latitude,
      longitude,
      lastUpdated: new Date()
    };

    // Calculate ETA to next stop if available
    if (bus.routeId && bus.nextStopId) {
      const nextStop = bus.routeId.stops.find(stop => stop.stopId === bus.nextStopId);
      if (nextStop) {
        const distance = GeoUtils.calculateDistance(
          { lat: latitude, lng: longitude },
          { lat: nextStop.location.latitude, lng: nextStop.location.longitude }
        );
        bus.estimatedArrival = GeoUtils.calculateETA(distance);
      }
    }

    await bus.save();

    // Emit real-time location update to passengers
    io.to(`route-${bus.routeId._id}`).emit('bus-location-update', {
      busId: bus._id,
      busNumber: bus.busNumber,
      location: bus.currentLocation,
      estimatedArrival: bus.estimatedArrival,
      currentPassengerCount: bus.currentPassengerCount
    });

    res.json({ message: 'Location updated successfully', bus });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update passenger count (called by driver when passengers board/alight)
app.put('/api/buses/:busId/passenger-count', async (req, res) => {
  try {
    const { count, action } = req.body; // action: 'set', 'increment', 'decrement'
    const bus = await Bus.findById(req.params.busId);

    if (!bus) {
      return res.status(404).json({ error: 'Bus not found' });
    }

    // Update passenger count based on action
    switch (action) {
      case 'set':
        bus.currentPassengerCount = count;
        break;
      case 'increment':
        bus.currentPassengerCount += count;
        break;
      case 'decrement':
        bus.currentPassengerCount = Math.max(0, bus.currentPassengerCount - count);
        break;
    }

    // Ensure count doesn't exceed bus capacity
    bus.currentPassengerCount = Math.min(bus.currentPassengerCount, bus.capacity);
    await bus.save();

    // Broadcast real-time passenger count update
    io.to(`route-${bus.routeId}`).emit('passenger-count-update', {
      busId: bus._id,
      currentCount: bus.currentPassengerCount,
      capacity: bus.capacity,
      occupancyPercentage: Math.round((bus.currentPassengerCount / bus.capacity) * 100)
    });

    res.json({ message: 'Passenger count updated', bus });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Driver starts a trip
app.post('/api/buses/:busId/start-trip', async (req, res) => {
  try {
    const bus = await Bus.findById(req.params.busId);
    if (!bus) {
      return res.status(404).json({ error: 'Bus not found' });
    }

    bus.status = 'active';
    bus.currentPassengerCount = 0;
    await bus.save();

    // Notify passengers that bus is starting
    io.to(`route-${bus.routeId}`).emit('trip-started', {
      busId: bus._id,
      busNumber: bus.busNumber,
      startTime: new Date()
    });

    res.json({ message: 'Trip started successfully', bus });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Driver ends a trip
app.post('/api/buses/:busId/end-trip', async (req, res) => {
  try {
    const bus = await Bus.findById(req.params.busId);
    if (!bus) {
      return res.status(404).json({ error: 'Bus not found' });
    }

    bus.status = 'inactive';
    bus.currentPassengerCount = 0;
    await bus.save();

    // Notify passengers that trip has ended
    io.to(`route-${bus.routeId}`).emit('trip-ended', {
      busId: bus._id,
      busNumber: bus.busNumber,
      endTime: new Date()
    });

    res.json({ message: 'Trip ended successfully', bus });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// API ROUTES - ROUTE MANAGEMENT
// ============================================================================

// Get all routes (including heritage routes)
app.get('/api/routes', async (req, res) => {
  try {
    const { heritage } = req.query;
    const filter = heritage === 'true' ? { isHeritageRoute: true } : {};

    const routes = await Route.find({ ...filter, isActive: true });
    res.json(routes);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get specific route with detailed stop information
app.get('/api/routes/:routeId', async (req, res) => {
  try {
    const route = await Route.findById(req.params.routeId);
    if (!route) {
      return res.status(404).json({ error: 'Route not found' });
    }

    // Get current buses on this route
    const buses = await Bus.find({ routeId: req.params.routeId, status: 'active' })
      .populate('driverId', 'name phone');

    res.json({
      route,
      activeBuses: buses,
      totalActiveBuses: buses.length
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// API ROUTES - QR TICKET BOOKING SYSTEM
// ============================================================================

// Book a new ticket with QR code generation
app.post('/api/tickets/book', async (req, res) => {
  try {
    const { 
      phone, 
      routeId, 
      fromStopId, 
      toStopId, 
      passengerName 
    } = req.body;

    // Validate route exists
    const route = await Route.findById(routeId);
    if (!route) {
      return res.status(404).json({ error: 'Route not found' });
    }

    // Find and validate stops
    const fromStop = route.stops.find(s => s.stopId === fromStopId);
    const toStop = route.stops.find(s => s.stopId === toStopId);

    if (!fromStop || !toStop) {
      return res.status(400).json({ error: 'Invalid stops selected' });
    }

    // Create or find passenger profile
    let passenger = await Passenger.findOne({ phone });
    if (!passenger) {
      passenger = new Passenger({
        phone,
        name: passengerName
      });
      await passenger.save();
    }

    // Generate unique ticket
    const ticketId = uuidv4();
    const validUntil = new Date();
    validUntil.setHours(validUntil.getHours() + 24); // Valid for 24 hours

    const ticket = new Ticket({
      ticketId,
      passengerId: passenger._id,
      routeId,
      fromStop: {
        stopId: fromStopId,
        name: fromStop.name
      },
      toStop: {
        stopId: toStopId,
        name: toStop.name
      },
      fare: route.fare,
      validUntil,
      status: 'booked'
    });

    // Generate QR code with ticket data
    const qrData = {
      ticketId,
      routeId,
      fromStop: fromStop.name,
      toStop: toStop.name,
      fare: route.fare,
      validUntil,
      passengerPhone: phone
    };

    const qrCodeUrl = await QRCode.toDataURL(JSON.stringify(qrData));
    ticket.qrCode = qrCodeUrl;
    await ticket.save();

    // Update passenger statistics
    passenger.totalTrips += 1;
    const existingRoute = passenger.frequentRoutes.find(
      r => r.routeId.toString() === routeId
    );
    if (existingRoute) {
      existingRoute.count += 1;
    } else {
      passenger.frequentRoutes.push({ routeId, count: 1 });
    }
    await passenger.save();

    res.status(201).json({
      success: true,
      ticket: {
        ticketId: ticket.ticketId,
        routeName: route.routeName,
        fromStop: fromStop.name,
        toStop: toStop.name,
        fare: ticket.fare,
        qrCode: ticket.qrCode,
        validUntil: ticket.validUntil,
        status: ticket.status
      },
      message: 'Ticket booked successfully'
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Validate QR ticket (called by driver/conductor)
app.post('/api/tickets/validate', async (req, res) => {
  try {
    const { ticketId, busId } = req.body;

    const ticket = await Ticket.findOne({ ticketId })
      .populate('routeId', 'routeName routeNumber')
      .populate('passengerId', 'name phone');

    if (!ticket) {
      return res.status(404).json({ 
        valid: false, 
        error: 'Ticket not found' 
      });
    }

    // Validation checks
    if (ticket.validUntil < new Date()) {
      return res.status(400).json({ 
        valid: false, 
        error: 'Ticket expired' 
      });
    }

    if (ticket.status === 'used') {
      return res.status(400).json({ 
        valid: false, 
        error: 'Ticket already used' 
      });
    }

    // Mark ticket as used
    ticket.status = 'used';
    ticket.busId = busId;
    await ticket.save();

    res.json({
      valid: true,
      ticket: {
        ticketId: ticket.ticketId,
        passengerName: ticket.passengerId?.name || 'Guest',
        routeName: ticket.routeId.routeName,
        fromStop: ticket.fromStop.name,
        toStop: ticket.toStop.name,
        fare: ticket.fare,
        validatedAt: new Date()
      },
      message: 'Ticket validated successfully'
    });

  } catch (error) {
    res.status(500).json({ 
      valid: false, 
      error: error.message 
    });
  }
});

// Get passenger's ticket history
app.get('/api/tickets/passenger/:phone', async (req, res) => {
  try {
    const passenger = await Passenger.findOne({ phone: req.params.phone });
    if (!passenger) {
      return res.status(404).json({ error: 'Passenger not found' });
    }

    const tickets = await Ticket.find({ passengerId: passenger._id })
      .populate('routeId', 'routeName routeNumber')
      .sort({ createdAt: -1 })
      .limit(10);

    res.json(tickets);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// API ROUTES - AI CHATBOT (MULTILINGUAL)
// ============================================================================

// Main chat endpoint for AI assistant
app.post('/api/chatbot/chat', async (req, res) => {
  try {
    const { message, language = 'english', context } = req.body;

    // Get relevant data for context
    let contextData = '';
    if (context?.routeId) {
      const route = await Route.findById(context.routeId);
      if (route) {
        contextData = `Route Information: ${route.routeName} (${route.routeNumber})
        Stops: ${route.stops.map(s => s.name).join(', ')}
        Fare: ₹${route.fare}
        Duration: ${route.estimatedDuration} minutes`;
      }
    }

    const systemPrompt = systemPrompts[language] || systemPrompts.english;

    // Call OpenAI API if available
    if (OPENAI_API_KEY) {
      const response = await axios.post(OPENAI_URL, {
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: systemPrompt + (contextData ? `\n\nCurrent Context: ${contextData}` : '')
          },
          {
            role: 'user',
            content: message
          }
        ],
        max_tokens: 200,
        temperature: 0.7
      }, {
        headers: {
          'Authorization': `Bearer ${OPENAI_API_KEY}`,
          'Content-Type': 'application/json'
        }
      });

      const aiResponse = response.data.choices[0].message.content;
      res.json({
        response: aiResponse,
        language,
        timestamp: new Date()
      });
    } else {
      // Fallback responses when OpenAI is not configured
      const fallbackResponses = {
        english: "Hello! I'm LokSafar AI Assistant. I can help you with bus routes, timings, and bookings. How can I assist you today?",
        hindi: "नमस्ते! मैं लोकसफर AI सहायक हूं। मैं आपको बस रूट, समय और बुकिंग में मदद कर सकता हूं।",
        punjabi: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਮੈਂ ਲੋਕਸਫਰ AI ਸਹਾਇਕ ਹਾਂ। ਮੈਂ ਤੁਹਾਨੂੰ ਬੱਸ ਰੂਟ ਅਤੇ ਸਮਾਂ ਦੀ ਜਾਣਕਾਰੀ ਦੇ ਸਕਦਾ ਹਾਂ।"
      };

      res.json({
        response: fallbackResponses[language] || fallbackResponses.english,
        language,
        timestamp: new Date(),
        fallback: true
      });
    }

  } catch (error) {
    console.error('Chatbot error:', error.message);

    const fallbackResponses = {
      english: "I'm sorry, I'm having trouble connecting right now. Please try again later.",
      hindi: "क्षमा करें, मुझे अभी कनेक्ट करने में समस्या हो रही है। कृपया बाद में पुनः प्रयास करें।",
      punjabi: "ਮਾਫ਼ ਕਰਨਾ, ਮੈਨੂੰ ਹੁਣ ਕਨੈਕਟ ਕਰਨ ਵਿੱਚ ਸਮੱਸਿਆ ਹੋ ਰਹੀ ਹੈ।"
    };

    res.json({
      response: fallbackResponses[language] || fallbackResponses.english,
      language,
      timestamp: new Date(),
      error: true
    });
  }
});

// Get common queries for quick access
app.get('/api/chatbot/common-queries', (req, res) => {
  const commonQueries = {
    english: [
      "What are the bus timings?",
      "How can I book a ticket?",
      "Where is my bus right now?",
      "Tell me about heritage routes",
      "How to use SOS feature?"
    ],
    hindi: [
      "बस का समय क्या है?",
      "टिकट कैसे बुक करें?",
      "मेरी बस अभी कहाँ है?",
      "विरासत मार्गों के बारे में बताएं",
      "SOS फीचर का उपयोग कैसे करें?"
    ],
    punjabi: [
      "ਬੱਸ ਦਾ ਸਮਾਂ ਕੀ ਹੈ?",
      "ਟਿਕਟ ਕਿਵੇਂ ਬੁੱਕ ਕਰਨਾ ਹੈ?",
      "ਮੇਰੀ ਬੱਸ ਹੁਣ ਕਿੱਥੇ ਹੈ?",
      "ਵਿਰਾਸਤੀ ਰੂਟਾਂ ਬਾਰੇ ਦੱਸੋ",
      "SOS ਫੀਚਰ ਦਾ ਵਰਤੋਂ ਕਿਵੇਂ ਕਰਨਾ ਹੈ?"
    ]
  };
  res.json(commonQueries);
});

// ============================================================================
// API ROUTES - SMS NOTIFICATIONS AND ALERTS
// ============================================================================

// Send ETA SMS alerts to subscribed passengers
app.post('/api/sms/send-eta', async (req, res) => {
  try {
    const { busId, stopId, phoneNumbers } = req.body;

    if (!twilioClient) {
      return res.status(503).json({ error: 'SMS service not configured' });
    }

    const bus = await Bus.findById(busId).populate('routeId');
    if (!bus) {
      return res.status(404).json({ error: 'Bus not found' });
    }

    const route = bus.routeId;
    const stop = route.stops.find(s => s.stopId === stopId);
    if (!stop) {
      return res.status(404).json({ error: 'Stop not found' });
    }

    // Calculate ETA (demo calculation)
    const eta = Math.max(1, Math.floor(Math.random() * 15) + 2);
    const messages = [];

    for (const phone of phoneNumbers) {
      try {
        const passenger = await Passenger.findOne({ phone });
        const language = passenger?.preferredLanguage || 'english';

        const messageText = smsTemplates.eta[language](
          bus.busNumber, 
          stop.name, 
          eta
        );

        const message = await twilioClient.messages.create({
          body: messageText,
          from: twilioNumber,
          to: phone
        });

        messages.push({
          phone,
          messageId: message.sid,
          status: 'sent'
        });

      } catch (error) {
        messages.push({
          phone,
          error: error.message,
          status: 'failed'
        });
      }
    }

    res.json({
      success: true,
      messagesSent: messages.filter(m => m.status === 'sent').length,
      messagesFailed: messages.filter(m => m.status === 'failed').length,
      details: messages
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Subscribe to SMS alerts for routes
app.post('/api/sms/subscribe', async (req, res) => {
  try {
    const { phone, routeId, language = 'english' } = req.body;

    let passenger = await Passenger.findOne({ phone });
    if (!passenger) {
      passenger = new Passenger({
        phone,
        preferredLanguage: language,
        alertPreferences: { smsAlerts: true }
      });
    } else {
      passenger.alertPreferences.smsAlerts = true;
      passenger.preferredLanguage = language;
    }

    // Add route to frequent routes
    const existingRoute = passenger.frequentRoutes.find(
      r => r.routeId.toString() === routeId
    );
    if (!existingRoute) {
      passenger.frequentRoutes.push({ routeId, count: 1 });
    }

    await passenger.save();

    // Send confirmation SMS
    if (twilioClient) {
      const route = await Route.findById(routeId);
      const confirmationMessages = {
        english: `✅ You're now subscribed to SMS alerts for ${route.routeName}. Reply STOP to unsubscribe.`,
        hindi: `✅ आप अब ${route.routeName} के लिए SMS अलर्ट के लिए सब्स्क्राइब हैं।`,
        punjabi: `✅ ਤੁਸੀਂ ਹੁਣ ${route.routeName} ਲਈ SMS ਅਲਰਟ ਲਈ ਸਬਸਕ੍ਰਾਈਬ ਹੋ।`
      };

      await twilioClient.messages.create({
        body: confirmationMessages[language],
        from: twilioNumber,
        to: phone
      });
    }

    res.json({ 
      success: true, 
      message: 'Successfully subscribed to SMS alerts',
      passenger 
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// API ROUTES - EMERGENCY SOS SYSTEM
// ============================================================================

// Create emergency SOS alert
app.post('/api/sos/create', async (req, res) => {
  try {
    const { 
      busId, 
      driverId, 
      passengerId, 
      alertType, 
      location, 
      description, 
      priority = 'high' 
    } = req.body;

    const sosAlert = new SOS({
      alertId: uuidv4(),
      busId,
      driverId,
      passengerId,
      alertType,
      location,
      description,
      priority,
      status: 'active'
    });

    await sosAlert.save();

    // Update bus status to emergency if bus is involved
    if (busId) {
      await Bus.findByIdAndUpdate(busId, { status: 'emergency' });
    }

    // Broadcast emergency alert to all connected clients
    io.emit('emergency-alert', {
      alertId: sosAlert.alertId,
      busId,
      alertType,
      location,
      priority,
      timestamp: new Date()
    });

    // Send emergency SMS to authorities (if configured)
    if (twilioClient) {
      const emergencyNumbers = [
        process.env.EMERGENCY_CONTROL_ROOM,
        // Add more emergency contacts
      ].filter(Boolean);

      const bus = busId ? await Bus.findById(busId) : null;
      const locationText = location ? `Lat: ${location.latitude}, Lng: ${location.longitude}` : 'Unknown location';

      for (const number of emergencyNumbers) {
        try {
          await twilioClient.messages.create({
            body: `🚨 EMERGENCY ALERT: ${alertType} reported ${bus ? `on Bus ${bus.busNumber}` : ''} at ${locationText}. Alert ID: ${sosAlert.alertId}`,
            from: twilioNumber,
            to: number
          });
        } catch (smsError) {
          console.error('Failed to send emergency SMS:', smsError);
        }
      }
    }

    res.status(201).json({
      success: true,
      alert: sosAlert,
      message: 'Emergency alert created and authorities notified'
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all active SOS alerts
app.get('/api/sos/active', async (req, res) => {
  try {
    const alerts = await SOS.find({ status: 'active' })
      .populate('busId', 'busNumber routeId')
      .populate('driverId', 'name phone')
      .sort({ createdAt: -1 });

    res.json(alerts);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update SOS alert status
app.put('/api/sos/:alertId/status', async (req, res) => {
  try {
    const { status, responderId } = req.body;

    const alert = await SOS.findOne({ alertId: req.params.alertId });
    if (!alert) {
      return res.status(404).json({ error: 'Alert not found' });
    }

    alert.status = status;
    if (responderId) alert.responderId = responderId;

    if (status === 'in-progress' && !alert.responseTime) {
      alert.responseTime = new Date();
    }

    if (status === 'resolved') {
      alert.resolutionTime = new Date();

      // Update bus status back to active
      if (alert.busId) {
        await Bus.findByIdAndUpdate(alert.busId, { status: 'active' });
      }
    }

    await alert.save();

    // Broadcast status update
    io.emit('alert-status-update', {
      alertId: alert.alertId,
      status: alert.status,
      responseTime: alert.responseTime,
      resolutionTime: alert.resolutionTime
    });

    res.json({
      success: true,
      alert,
      message: `Alert status updated to ${status}`
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// API ROUTES - DRIVER DASHBOARD
// ============================================================================

// Driver login endpoint
app.post('/api/driver/login', async (req, res) => {
  try {
    const { driverId, phone } = req.body;

    let driver = await Driver.findOne({ 
      $or: [{ driverId }, { phone }] 
    }).populate('currentBusId');

    if (!driver) {
      return res.status(404).json({ error: 'Driver not found' });
    }

    driver.status = 'on-duty';
    driver.currentLocation = {
      latitude: req.body.latitude || 0,
      longitude: req.body.longitude || 0,
      lastUpdated: new Date()
    };

    await driver.save();

    res.json({
      success: true,
      driver,
      message: 'Driver logged in successfully'
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get driver dashboard data
app.get('/api/driver/:driverId/dashboard', async (req, res) => {
  try {
    const driver = await Driver.findOne({ driverId: req.params.driverId })
      .populate({
        path: 'currentBusId',
        populate: {
          path: 'routeId',
          model: 'Route'
        }
      });

    if (!driver) {
      return res.status(404).json({ error: 'Driver not found' });
    }

    let dashboardData = {
      driver: {
        name: driver.name,
        driverId: driver.driverId,
        status: driver.status
      },
      bus: null,
      route: null,
      nextStop: null,
      completedTrips: 0
    };

    if (driver.currentBusId) {
      const bus = driver.currentBusId;
      dashboardData.bus = {
        busNumber: bus.busNumber,
        status: bus.status,
        capacity: bus.capacity,
        currentPassengerCount: bus.currentPassengerCount,
        location: bus.currentLocation
      };

      if (bus.routeId) {
        const route = bus.routeId;
        dashboardData.route = {
          routeName: route.routeName,
          routeNumber: route.routeNumber,
          stops: route.stops,
          totalStops: route.stops.length
        };

        // Find next stop
        if (bus.nextStopId) {
          dashboardData.nextStop = route.stops.find(
            stop => stop.stopId === bus.nextStopId
          );
        } else {
          dashboardData.nextStop = route.stops[0]; // First stop if none set
        }
      }
    }

    res.json(dashboardData);

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update driver location
app.put('/api/driver/:driverId/location', async (req, res) => {
  try {
    const { latitude, longitude } = req.body;

    const driver = await Driver.findOne({ driverId: req.params.driverId });
    if (!driver) {
      return res.status(404).json({ error: 'Driver not found' });
    }

    driver.currentLocation = {
      latitude,
      longitude,
      lastUpdated: new Date()
    };

    await driver.save();

    // Also update the bus location if driver is assigned
    if (driver.currentBusId) {
      await Bus.findByIdAndUpdate(driver.currentBusId, {
        currentLocation: {
          latitude,
          longitude,
          lastUpdated: new Date()
        }
      });
    }

    res.json({
      success: true,
      message: 'Location updated successfully',
      location: driver.currentLocation
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Driver logout
app.post('/api/driver/:driverId/logout', async (req, res) => {
  try {
    const driver = await Driver.findOne({ driverId: req.params.driverId });
    if (!driver) {
      return res.status(404).json({ error: 'Driver not found' });
    }

    driver.status = 'off-duty';
    await driver.save();

    // Set bus to inactive
    if (driver.currentBusId) {
      await Bus.findByIdAndUpdate(driver.currentBusId, { 
        status: 'inactive' 
      });
    }

    res.json({
      success: true,
      message: 'Driver logged out successfully'
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// API ROUTES - PASSENGER MANAGEMENT
// ============================================================================

// Create or update passenger profile
app.post('/api/passengers/profile', async (req, res) => {
  try {
    const { phone, name, email, preferredLanguage } = req.body;

    let passenger = await Passenger.findOne({ phone });

    if (!passenger) {
      passenger = new Passenger({
        phone,
        name,
        email,
        preferredLanguage
      });
    } else {
      if (name) passenger.name = name;
      if (email) passenger.email = email;
      if (preferredLanguage) passenger.preferredLanguage = preferredLanguage;
    }

    await passenger.save();

    res.json({
      success: true,
      passenger,
      message: passenger.isNew ? 'Profile created' : 'Profile updated'
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get passenger recommendations based on travel history
app.get('/api/passengers/:phone/recommendations', async (req, res) => {
  try {
    const passenger = await Passenger.findOne({ phone: req.params.phone })
      .populate('frequentRoutes.routeId');

    if (!passenger) {
      return res.status(404).json({ error: 'Passenger not found' });
    }

    // Get frequently used routes
    const frequentRoutes = passenger.frequentRoutes
      .sort((a, b) => b.count - a.count)
      .slice(0, 3);

    // Get heritage routes for cultural interest
    const heritageRoutes = await Route.find({ 
      isHeritageRoute: true, 
      isActive: true 
    }).limit(3);

    res.json({
      frequentRoutes: frequentRoutes.map(fr => ({
        route: fr.routeId,
        usageCount: fr.count
      })),
      heritageRoutes,
      totalTrips: passenger.totalTrips,
      memberSince: passenger.createdAt
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// ERROR HANDLING MIDDLEWARE
// ============================================================================

// 404 handler for undefined routes
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Route not found',
    message: 'The requested endpoint does not exist',
    availableEndpoints: [
      'GET /api/health',
      'GET /api/buses',
      'GET /api/routes',
      'POST /api/tickets/book',
      'POST /api/chatbot/chat',
      'POST /api/sos/create'
    ]
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('❌ Error:', err.stack);

  // MongoDB validation errors
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map(e => e.message);
    return res.status(400).json({
      error: 'Validation Error',
      details: errors
    });
  }

  // MongoDB duplicate key errors
  if (err.code === 11000) {
    return res.status(400).json({
      error: 'Duplicate Entry',
      message: 'Resource already exists'
    });
  }

  // Default server error
  res.status(500).json({ 
    error: 'Internal Server Error',
    message: 'Something went wrong on our end'
  });
});

// ============================================================================
// DATABASE SEEDING (DEMO DATA)
// ============================================================================

// Function to create demo data for hackathon
async function seedDemoData() {
  try {
    // Check if data already exists
    const routeCount = await Route.countDocuments();
    if (routeCount > 0) {
      console.log('📊 Demo data already exists');
      return;
    }

    console.log('🌱 Seeding demo data...');

    // Create sample routes
    const routes = [
      {
        routeName: 'Amritsar to Kapurthala',
        routeNumber: 'PB001',
        isHeritageRoute: true,
        heritageDescription: 'Historic route connecting Golden Temple to Jagatjit Palace',
        fare: 45,
        estimatedDuration: 90,
        operatingHours: { start: '06:00', end: '22:00' },
        frequency: 30,
        stops: [
          {
            stopId: 'AMR001',
            name: 'Golden Temple',
            location: { latitude: 31.6200, longitude: 74.8765 },
            isHeritageStop: true,
            description: 'Holiest shrine of Sikhism',
            estimatedTime: 0
          },
          {
            stopId: 'AMR002',
            name: 'Amritsar Bus Stand',
            location: { latitude: 31.6340, longitude: 74.8723 },
            estimatedTime: 15
          },
          {
            stopId: 'KPT001',
            name: 'Kapurthala Palace',
            location: { latitude: 31.3800, longitude: 75.3800 },
            isHeritageStop: true,
            description: 'Beautiful Jagatjit Palace',
            estimatedTime: 90
          }
        ]
      },
      {
        routeName: 'Ludhiana to Bathinda',
        routeNumber: 'PB002',
        fare: 65,
        estimatedDuration: 120,
        operatingHours: { start: '05:30', end: '23:00' },
        frequency: 45,
        stops: [
          {
            stopId: 'LDH001',
            name: 'Ludhiana Central',
            location: { latitude: 30.9010, longitude: 75.8573 },
            estimatedTime: 0
          },
          {
            stopId: 'BTI001',
            name: 'Bathinda Junction',
            location: { latitude: 30.2110, longitude: 74.9455 },
            estimatedTime: 120
          }
        ]
      }
    ];

    const createdRoutes = await Route.insertMany(routes);
    console.log(`✅ Created ${createdRoutes.length} demo routes`);

    // Create sample drivers
    const drivers = [
      {
        driverId: 'DRV001',
        name: 'Harpreet Singh',
        phone: '+91-98765-43210',
        licenseNumber: 'PB12345678',
        status: 'off-duty'
      },
      {
        driverId: 'DRV002',
        name: 'Jasbir Kaur',
        phone: '+91-98765-43211',
        licenseNumber: 'PB87654321',
        status: 'off-duty'
      }
    ];

    const createdDrivers = await Driver.insertMany(drivers);
    console.log(`✅ Created ${createdDrivers.length} demo drivers`);

    // Create sample buses
    const buses = [
      {
        busNumber: 'PB01A1234',
        routeId: createdRoutes[0]._id,
        driverId: createdDrivers[0]._id,
        currentLocation: {
          latitude: 31.6200,
          longitude: 74.8765,
          lastUpdated: new Date()
        },
        capacity: 40,
        currentPassengerCount: 0,
        status: 'inactive'
      },
      {
        busNumber: 'PB02B5678',
        routeId: createdRoutes[1]._id,
        driverId: createdDrivers[1]._id,
        currentLocation: {
          latitude: 30.9010,
          longitude: 75.8573,
          lastUpdated: new Date()
        },
        capacity: 35,
        currentPassengerCount: 0,
        status: 'inactive'
      }
    ];

    const createdBuses = await Bus.insertMany(buses);
    console.log(`✅ Created ${createdBuses.length} demo buses`);

    // Update drivers with their assigned buses
    await Driver.findByIdAndUpdate(createdDrivers[0]._id, { currentBusId: createdBuses[0]._id });
    await Driver.findByIdAndUpdate(createdDrivers[1]._id, { currentBusId: createdBuses[1]._id });

    console.log('🎉 Demo data seeding completed!');

  } catch (error) {
    console.error('❌ Error seeding demo data:', error);
  }
}

// ============================================================================
// SERVER STARTUP
// ============================================================================

const PORT = process.env.PORT || 5000;

server.listen(PORT, async () => {
  console.log(`🚍 LokSafar Punjab Backend running on port ${PORT}`);
  console.log(`📱 Frontend URL: ${process.env.FRONTEND_URL || 'http://localhost:3000'}`);
  console.log(`🗄️  Database: ${process.env.MONGODB_URI ? 'Cloud MongoDB' : 'Local MongoDB'}`);
  console.log(`📞 SMS Service: ${twilioClient ? '✅ Configured' : '❌ Not configured'}`);
  console.log(`🤖 AI Chatbot: ${OPENAI_API_KEY ? '✅ Configured' : '❌ Not configured'}`);

  // Seed demo data for hackathon
  await seedDemoData();

  console.log('🟢 All systems ready!');
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('🔄 SIGTERM received, shutting down gracefully');
  server.close(() => {
    console.log('👋 Process terminated');
  });
});

module.exports = app;

/*
 * ============================================================================
 * DEPLOYMENT INSTRUCTIONS
 * ============================================================================
 * 
 * 1. Environment Variables Required:
 *    - MONGODB_URI: MongoDB connection string
 *    - TWILIO_ACCOUNT_SID: Twilio account SID
 *    - TWILIO_AUTH_TOKEN: Twilio auth token
 *    - TWILIO_PHONE_NUMBER: Twilio phone number
 *    - OPENAI_API_KEY: OpenAI API key
 *    - FRONTEND_URL: Your frontend URL
 * 
 * 2. Dependencies (install with npm install):
 *    All dependencies are listed in the require statements above
 * 
 * 3. Quick Deploy Options:
 *    - Railway: Connect GitHub repo, set env vars, deploy
 *    - Render: Connect GitHub repo, set env vars, deploy
 *    - Heroku: heroku create, set config vars, git push heroku main
 * 
 * 4. Database:
 *    - Use MongoDB Atlas for cloud database
 *    - Local: Install MongoDB and run mongod
 * 
 * 5. Testing:
 *    - Health check: GET /api/health
 *    - System stats: GET /api/system/stats
 *    - Routes: GET /api/routes
 * 
 * ============================================================================
 */
