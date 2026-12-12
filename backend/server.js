import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

import authRoutes from './src/routes/authRoutes.js';
import adsRoutes from './src/routes/adsRoutes.js';
import mediaRoutes from './src/routes/mediaRoutes.js';
import reviewsRoutes from './src/routes/reviewsRoutes.js';
import socialRoutes from './src/routes/socialRoutes.js';
import settingsRoutes from './src/routes/settingsRoutes.js';
import coursesRoutes from './src/routes/coursesRoutes.js';
import noticesRoutes from './src/routes/noticesRoutes.js';
import galleryRoutes from './src/routes/galleryRoutes.js';
import instagramRoutes from './src/routes/instagramRoutes.js';
import syllabusRoutes from './src/routes/syllabusRoutes.js';
import paymentRoutes from './src/routes/paymentRoutes.js';
import staffRoutes from './src/routes/staffRoutes.js';
import liveClassRoutes from './src/routes/liveClassRoutes.js';
import { getDB, saveDB, connectOnlineMongoDB, InquiryModel, lastMongoError } from './src/config/db.js';
import { requireStaffOrAdmin } from './src/middleware/authMiddleware.js';
import mongoose from 'mongoose';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

// Security hardening: Disable Express fingerprinting header
app.disable('x-powered-by');

// Security Headers Middleware
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Middleware to ensure database connection on serverless invocations (wait even if currently connecting)
app.use(async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      await connectOnlineMongoDB();
    }
  } catch (e) {}
  next();
});

// Security & Middleware
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

// Lightweight in-memory rate limiter for auth routes (Anti-DoS / Brute-force protection)
const authAttempts = new Map();
const rateLimitAuth = (limit = 20, windowMs = 60 * 1000) => (req, res, next) => {
  const ip = req.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const record = authAttempts.get(ip) || { count: 0, resetTime: now + windowMs };

  if (now > record.resetTime) {
    record.count = 1;
    record.resetTime = now + windowMs;
  } else {
    record.count++;
  }
  authAttempts.set(ip, record);

  if (record.count > limit) {
    return res.status(429).json({
      success: false,
      message: 'Too many authentication attempts. Please wait a minute before trying again.'
    });
  }
  next();
};

// Periodically clean up rate limiter map every 10 minutes
setInterval(() => {
  const now = Date.now();
  for (const [ip, record] of authAttempts.entries()) {
    if (now > record.resetTime) authAttempts.delete(ip);
  }
}, 10 * 60 * 1000).unref();

// Static uploads directory
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Health Check
app.get('/api/health', (req, res) => {
  const isMongoConnected = mongoose.connection.readyState === 1;
  res.json({
    status: 'OK',
    institute: 'Learning Coaching Center (L.C.C.)',
    version: '2.0.0-production',
    database: isMongoConnected ? 'MongoDB Atlas (Online Cloud Database)' : 'Serverless Fallback Engine',
    databaseConnected: isMongoConnected,
    ...(lastMongoError && !isMongoConnected ? { databaseError: lastMongoError } : {}),
    timestamp: new Date().toISOString()
  });
});

// Prevent Vercel serverless instances from serving empty store.json fallback for protected admin/staff data if MongoDB is temporarily disconnected
const requireLiveMongoOnVercel = (req, res, next) => {
  if (process.env.VERCEL && mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      success: false,
      message: 'Cloud database connecting, please retry in a moment.'
    });
  }
  next();
};
app.use(['/api/inquiries', '/api/staff', '/api/payments/transactions', '/api/auth/users', '/api/settings'], requireLiveMongoOnVercel);

// REST API Endpoints with rate-limiting on auth
app.use('/api/auth', rateLimitAuth(25, 60 * 1000), authRoutes);
app.use('/api/ads', adsRoutes);
app.use('/api/media', mediaRoutes);
app.use('/api/reviews', reviewsRoutes);
app.use('/api/socials', socialRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/courses', coursesRoutes);
app.use('/api/notices', noticesRoutes);
app.use('/api/gallery', galleryRoutes);
app.use('/api/instagram', instagramRoutes);
app.use('/api/syllabus', syllabusRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/staff', staffRoutes);
app.use('/api/live-classes', liveClassRoutes);

// Inquiries Endpoints (Protected for reading/updating, public for new student leads)
app.get('/api/inquiries', requireStaffOrAdmin, async (req, res) => {
  try {
    if (mongoose.connection.readyState === 1) {
      const inquiries = await InquiryModel.find().sort({ _id: -1 });
      return res.json({ success: true, data: inquiries });
    }
    const db = getDB();
    res.json({ success: true, data: db.inquiries || [] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.post('/api/inquiries', async (req, res) => {
  try {
    const inquiry = {
      id: `inq-${Date.now()}`,
      ...req.body,
      date: new Date().toISOString().split('T')[0],
      status: 'New'
    };
    if (mongoose.connection.readyState === 1) {
      const created = await InquiryModel.create(inquiry);
      return res.status(201).json({ success: true, message: 'Inquiry received. Counseling desk will contact you.', data: created });
    }
    const db = getDB();
    if (!db.inquiries) db.inquiries = [];
    db.inquiries.unshift(inquiry);
    saveDB(db);
    res.status(201).json({ success: true, message: 'Inquiry received. Counseling desk will contact you.', data: inquiry });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.patch('/api/inquiries/:id', requireStaffOrAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    if (mongoose.connection.readyState === 1) {
      const updated = await InquiryModel.findOneAndUpdate({ id }, { status }, { new: true });
      return res.json({ success: true, message: 'Inquiry status updated', data: updated });
    }
    const db = getDB();
    const inq = (db.inquiries || []).find(i => i.id === id);
    if (inq) inq.status = status;
    saveDB(db);
    res.json({ success: true, message: 'Inquiry status updated', data: inq });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.delete('/api/inquiries/:id', requireStaffOrAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    if (mongoose.connection.readyState === 1) {
      const deleted = await InquiryModel.findOneAndDelete({
        $or: [{ id }, { _id: mongoose.isValidObjectId(id) ? id : null }]
      });
      if (!deleted) return res.status(404).json({ success: false, message: 'Inquiry not found.' });
      return res.json({ success: true, message: 'Inquiry deleted successfully.' });
    }
    const db = getDB();
    db.inquiries = (db.inquiries || []).filter(i => i.id !== id && i._id !== id);
    saveDB(db);
    res.json({ success: true, message: 'Inquiry deleted successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 404 Handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Endpoint not found.' });
});

// Global Error Handler (Prevents server crash on unhandled route errors)
app.use((err, req, res, next) => {
  console.error('Server Error:', err);
  res.status(500).json({ success: false, message: 'Internal server error occurred.' });
});

// Uncaught Exception & Promise Rejection Handlers to prevent Node.js crash
process.on('uncaughtException', (err) => {
  console.error('Critical Uncaught Exception:', err);
});
process.on('unhandledRejection', (reason, promise) => {
  console.error('Critical Unhandled Rejection at:', promise, 'reason:', reason);
});

// Start Server if run directly
if (process.env.NODE_ENV !== 'test' && !process.env.VERCEL) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 L.C.C. Production Backend API active on port ${PORT} (0.0.0.0)`);
    console.log(`📡 Health Check: http://localhost:${PORT}/api/health`);
  });
}

export default app;
