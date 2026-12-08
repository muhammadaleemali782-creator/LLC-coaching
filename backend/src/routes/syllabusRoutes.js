import express from 'express';
import { getDB, saveDB, SyllabusModel } from '../config/db.js';
import { requireAdmin } from '../middleware/authMiddleware.js';
import mongoose from 'mongoose';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    if (mongoose.connection.readyState === 1) {
      const syllabus = await SyllabusModel.find();
      return res.json({ success: true, data: syllabus });
    }
    const db = getDB();
    res.json({ success: true, data: db.syllabus || [] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/', requireAdmin, async (req, res) => {
  try {
    const { _id, __v, ...rest } = req.body || {};
    const syl = {
      ...rest,
      id: rest.id || `syl-${Date.now()}`
    };
    if (mongoose.connection.readyState === 1) {
      const created = await SyllabusModel.create(syl);
      return res.status(201).json({ success: true, message: 'Syllabus added', data: created });
    }
    const db = getDB();
    if (!db.syllabus) db.syllabus = [];
    db.syllabus.push(syl);
    saveDB(db);
    res.status(201).json({ success: true, message: 'Syllabus added', data: syl });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.put('/:id', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { _id, __v, ...updates } = req.body || {};
    if (mongoose.connection.readyState === 1) {
      const filter = mongoose.isValidObjectId(id) ? { $or: [{ id }, { _id: id }] } : { id };
      const updated = await SyllabusModel.findOneAndUpdate(
        filter,
        { $set: { ...updates, id: updates.id || id } },
        { new: true, upsert: true, setDefaultsOnInsert: true }
      );
      return res.json({ success: true, message: 'Syllabus updated successfully!', data: updated });
    }
    const db = getDB();
    if (!db.syllabus) db.syllabus = [];
    const idx = db.syllabus.findIndex(s => s.id === id || s._id === id);
    if (idx !== -1) {
      db.syllabus[idx] = { ...db.syllabus[idx], ...updates };
      saveDB(db);
      return res.json({ success: true, message: 'Syllabus updated successfully!', data: db.syllabus[idx] });
    }
    res.status(404).json({ success: false, message: 'Syllabus not found' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    if (mongoose.connection.readyState === 1) {
      const filter = mongoose.isValidObjectId(id) ? { $or: [{ id }, { _id: id }] } : { id };
      await SyllabusModel.deleteOne(filter);
      return res.json({ success: true, message: 'Syllabus deleted' });
    }
    const db = getDB();
    db.syllabus = (db.syllabus || []).filter(s => s.id !== id && s._id !== id);
    saveDB(db);
    res.json({ success: true, message: 'Syllabus deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
