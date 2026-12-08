import { getDB, saveDB, SettingModel } from '../config/db.js';
import mongoose from 'mongoose';

export const getSettings = async (req, res) => {
  try {
    if (mongoose.connection.readyState === 1) {
      const settings = await SettingModel.findOne();
      if (settings) return res.json({ success: true, data: settings });
    }
    const db = getDB();
    res.json({ success: true, data: db.settings || {} });
  } catch (err) {
    const db = getDB();
    res.json({ success: true, data: db.settings || {} });
  }
};

export const updateSettings = async (req, res) => {
  try {
    // Strip immutable Mongoose metadata (_id, __v) so $set never fails with immutable _id errors
    const { _id, __v, createdAt, updatedAt, ...safeFields } = req.body || {};

    if (process.env.VERCEL && mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        success: false,
        message: 'Cloud database connecting, please retry saving visual changes in a moment.'
      });
    }

    if (mongoose.connection.readyState === 1) {
      const settings = await SettingModel.findOneAndUpdate(
        {},
        { $set: safeFields },
        { new: true, upsert: true, setDefaultsOnInsert: true }
      );
      return res.json({ success: true, message: 'Website branding & settings updated successfully in Cloud MongoDB!', data: settings });
    }
    const db = getDB();
    db.settings = { ...db.settings, ...safeFields };
    saveDB(db);

    res.json({ success: true, message: 'Website branding & settings updated successfully!', data: db.settings });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
