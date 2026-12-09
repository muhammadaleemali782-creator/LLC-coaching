import express from 'express';
import { getPDFs, createPDF, deletePDF, trackPDFDownload, getVideos, createVideo, updateVideo, toggleVideoStatus, deleteVideo } from '../controllers/mediaController.js';
import { requireAdmin, requireStaffOrAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

// PDFs (Teachers/Staff & Admin can publish PDFs)
router.get('/pdfs', getPDFs);
router.post('/pdfs', requireStaffOrAdmin, createPDF);
router.delete('/pdfs/:id', requireStaffOrAdmin, deletePDF);
router.post('/pdfs/download/:id', trackPDFDownload);

// Videos (Teachers/Staff & Admin can publish lecture replays)
router.get('/videos', getVideos);
router.post('/videos', requireStaffOrAdmin, createVideo);
router.put('/videos/:id', requireAdmin, updateVideo);
router.patch('/videos/:id/toggle', requireAdmin, toggleVideoStatus);
router.delete('/videos/:id', requireAdmin, deleteVideo);

export default router;
