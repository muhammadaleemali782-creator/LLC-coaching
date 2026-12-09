import express from 'express';
import {
  getLiveClasses,
  getLiveClassById,
  createLiveClass,
  updateLiveClass,
  updateLivePdfState,
  addLiveChatMessage,
  deleteLiveClass,
  postLiveSignal,
  getLiveSignals
} from '../controllers/liveClassController.js';
import { requireStaffOrAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public / Student discovery & live sync
router.get('/', getLiveClasses);
router.get('/:id', getLiveClassById);

// Teacher / Staff / Admin live broadcast controls
router.post('/', requireStaffOrAdmin, createLiveClass);
router.put('/:id', requireStaffOrAdmin, updateLiveClass);
router.patch('/:id/pdf-state', requireStaffOrAdmin, updateLivePdfState);
router.delete('/:id', requireStaffOrAdmin, deleteLiveClass);

// Live classroom doubt chat (available to active viewers & teachers)
router.post('/:id/chat', addLiveChatMessage);

// Lightweight WebRTC signaling for in-app Camera / Screen streaming
router.post('/:id/signal', postLiveSignal);
router.get('/:id/signals', getLiveSignals);

export default router;
