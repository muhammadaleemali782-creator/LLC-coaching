import { getDB, saveDB, SettingModel, connectOnlineMongoDB } from '../config/db.js';
import mongoose from 'mongoose';

const runWithMongo = async (op) => {
  if (mongoose.connection.readyState !== 1) {
    await connectOnlineMongoDB();
  }
  if (mongoose.connection.readyState !== 1) {
    return { unavailable: true, result: null };
  }
  try {
    return { unavailable: false, result: await op() };
  } catch (err) {
    // Recover once from stale/thawed serverless socket connections
    const reconnected = await connectOnlineMongoDB(true);
    if (reconnected && mongoose.connection.readyState === 1) {
      return { unavailable: false, result: await op() };
    }
    throw err;
  }
};

export const getSettings = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  try {
    const { unavailable, result: settings } = await runWithMongo(() => SettingModel.findOne());
    if (!unavailable && settings) {
      return res.json({ success: true, data: settings });
    }
    if (process.env.VERCEL) {
      return res.status(503).json({
        success: false,
        message: 'Cloud database reconnecting, please retry in a moment.'
      });
    }
    const db = getDB();
    res.json({ success: true, data: db.settings || {} });
  } catch (err) {
    if (process.env.VERCEL) {
      return res.status(503).json({
        success: false,
        message: 'Cloud settings temporarily unavailable, please retry.'
      });
    }
    const db = getDB();
    res.json({ success: true, data: db.settings || {} });
  }
};

export const updateSettings = async (req, res) => {
  try {
    // Strip immutable Mongoose metadata (_id, __v) so $set never fails with immutable _id errors
    const { _id, __v, createdAt, updatedAt, ...safeFields } = req.body || {};

    const { unavailable, result: settings } = await runWithMongo(() =>
      SettingModel.findOneAndUpdate(
        {},
        { $set: safeFields },
        { new: true, upsert: true, setDefaultsOnInsert: true }
      )
    );

    if (!unavailable && settings) {
      return res.json({ success: true, message: 'Website branding & settings updated successfully in Cloud MongoDB!', data: settings });
    }

    if (process.env.VERCEL) {
      return res.status(503).json({
        success: false,
        message: 'Cloud database connecting, please retry saving visual changes in a moment.'
      });
    }

    const db = getDB();
    db.settings = { ...db.settings, ...safeFields };
    saveDB(db);

    res.json({ success: true, message: 'Website branding & settings updated successfully!', data: db.settings });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
