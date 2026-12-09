import { getDB, saveDB, LiveClassModel, LiveSignalModel } from '../config/db.js';
import mongoose from 'mongoose';

const MAX_CHAT_MESSAGES = 120;
const SIGNAL_TTL_MS = 90 * 1000;

const sanitizeLivePdf = (pdfInput = {}, existing = {}) => {
  const hasPdf = Boolean(pdfInput.hasPdf ?? existing.hasPdf ?? (pdfInput.pdfUrl || existing.pdfUrl));
  return {
    hasPdf,
    materialId: typeof pdfInput.materialId === 'string' ? pdfInput.materialId : (existing.materialId || ''),
    title: typeof pdfInput.title === 'string' ? pdfInput.title.trim() : (existing.title || ''),
    pdfUrl: typeof pdfInput.pdfUrl === 'string' ? pdfInput.pdfUrl.trim() : (existing.pdfUrl || ''),
    totalPages: Math.max(1, Number(pdfInput.totalPages ?? existing.totalPages) || 1),
    currentPage: Math.max(1, Number(pdfInput.currentPage ?? existing.currentPage) || 1),
    allowDownload: pdfInput.allowDownload !== undefined ? Boolean(pdfInput.allowDownload) : (existing.allowDownload ?? true),
    publishedToVault: pdfInput.publishedToVault !== undefined ? Boolean(pdfInput.publishedToVault) : Boolean(existing.publishedToVault),
    annotations: Array.isArray(pdfInput.annotations) ? pdfInput.annotations.slice(-300) : (existing.annotations || []),
    laserPointer: pdfInput.laserPointer !== undefined ? pdfInput.laserPointer : (existing.laserPointer || null),
    updatedAt: Date.now()
  };
};

// In-memory signal fallback when MongoDB is disconnected in local dev
let memorySignals = [];
const pruneMemorySignals = () => {
  const cutoff = Date.now() - SIGNAL_TTL_MS;
  memorySignals = memorySignals.filter(s => (s.createdAt || 0) >= cutoff);
};

// 1. Get all live & scheduled classes (optionally filtered by status or teacherId)
export const getLiveClasses = async (req, res) => {
  const { status, teacherId, includeEnded } = req.query;
  const sortClasses = (items) => {
    const rank = { live: 0, scheduled: 1, ended: 2 };
    return [...items].sort((a, b) => {
      const ra = rank[a.status] ?? 3;
      const rb = rank[b.status] ?? 3;
      if (ra !== rb) return ra - rb;
      return String(b.startedAt || b.createdAt || '').localeCompare(String(a.startedAt || a.createdAt || ''));
    });
  };

  try {
    if (mongoose.connection.readyState === 1) {
      const query = {};
      if (status && status !== 'all') {
        query.status = status;
      } else if (includeEnded === 'false') {
        query.status = { $in: ['live', 'scheduled'] };
      }
      if (teacherId) query.teacherId = teacherId;
      // Omit heavy base64 pdfUrl on list endpoints if present; expose hasPdf & metadata cleanly
      const docs = await LiveClassModel.find(query).sort({ _id: -1 }).limit(50);
      const list = sortClasses(docs.map(d => (d.toObject ? d.toObject() : d)));
      return res.json({ success: true, count: list.length, data: list });
    }
  } catch (err) {}

  const db = getDB();
  let list = db.liveClasses || [];
  if (status && status !== 'all') {
    list = list.filter(c => c.status === status);
  } else if (includeEnded === 'false') {
    list = list.filter(c => c.status === 'live' || c.status === 'scheduled');
  }
  if (teacherId) {
    list = list.filter(c => c.teacherId === teacherId);
  }
  const sorted = sortClasses(list);
  res.json({ success: true, count: sorted.length, data: sorted });
};

// 2. Get single live class (supports ?sync=1 to omit heavy pdfUrl during fast polling)
export const getLiveClassById = async (req, res) => {
  const { id } = req.params;
  const syncOnly = req.query.sync === '1' || req.query.metaOnly === '1';

  const shapeSyncResponse = (doc) => {
    const obj = doc?.toObject ? doc.toObject() : { ...doc };
    if (syncOnly && obj.livePdf) {
      const { pdfUrl, ...restPdf } = obj.livePdf;
      obj.livePdf = {
        ...restPdf,
        hasPdf: Boolean(obj.livePdf.hasPdf || pdfUrl),
        pdfUrlLength: pdfUrl ? pdfUrl.length : 0
      };
    }
    return obj;
  };

  try {
    if (mongoose.connection.readyState === 1) {
      const projection = syncOnly ? { 'livePdf.pdfUrl': 0 } : undefined;
      const found = await LiveClassModel.findOne({ id }, projection);
      if (!found) {
        return res.status(404).json({ success: false, message: 'Live class session not found.' });
      }
      return res.json({ success: true, data: shapeSyncResponse(found) });
    }
  } catch (err) {}

  const db = getDB();
  const found = (db.liveClasses || []).find(c => c.id === id);
  if (!found) {
    return res.status(404).json({ success: false, message: 'Live class session not found.' });
  }
  res.json({ success: true, data: shapeSyncResponse(found) });
};

// 3. Create / Start a Live Class + optional Live PDF
export const createLiveClass = async (req, res) => {
  const {
    title,
    subject,
    targetClass,
    branch,
    teacherId,
    teacherName,
    status,
    streamType,
    streamUrl,
    pinnedNote,
    scheduledAt,
    livePdf
  } = req.body || {};

  if (!title || !String(title).trim()) {
    return res.status(400).json({ success: false, message: 'Live class title is required.' });
  }

  const nowIso = new Date().toISOString();
  const resolvedStatus = status === 'scheduled' ? 'scheduled' : 'live';
  const session = {
    id: `live-${Date.now()}`,
    title: String(title).trim(),
    subject: String(subject || 'General').trim(),
    targetClass: String(targetClass || 'All Students').trim(),
    branch: String(branch || 'Palahipatti Main Campus (Sindhora Rd)').trim(),
    teacherId: String(teacherId || req.user?.id || 'staff-faculty'),
    teacherName: String(teacherName || req.user?.name || 'LCC Faculty').trim(),
    status: resolvedStatus,
    streamType: streamType || 'youtube',
    streamUrl: String(streamUrl || '').trim(),
    pinnedNote: String(pinnedNote || '').trim(),
    scheduledAt: String(scheduledAt || '').trim(),
    startedAt: resolvedStatus === 'live' ? nowIso : '',
    endedAt: '',
    livePdf: sanitizeLivePdf(livePdf || {}),
    chatMessages: [],
    createdAt: nowIso
  };

  try {
    if (mongoose.connection.readyState === 1) {
      const created = await LiveClassModel.create(session);
      return res.status(201).json({
        success: true,
        message: resolvedStatus === 'live' ? 'Live class started!' : 'Live class scheduled!',
        data: created
      });
    }
  } catch (err) {
    console.error('LiveClassModel.create error:', err.message);
  }

  const db = getDB();
  if (!db.liveClasses) db.liveClasses = [];
  db.liveClasses.unshift(session);
  saveDB(db);

  res.status(201).json({
    success: true,
    message: resolvedStatus === 'live' ? 'Live class started!' : 'Live class scheduled!',
    data: session
  });
};

// 4. Update Live Class details, status (go live / end), stream, or swap Live PDF
export const updateLiveClass = async (req, res) => {
  const { id } = req.params;
  const updates = { ...(req.body || {}) };
  delete updates._id;
  delete updates.__v;

  const nowIso = new Date().toISOString();
  if (updates.status === 'live' && !updates.startedAt) {
    updates.startedAt = nowIso;
    updates.endedAt = '';
  }
  if (updates.status === 'ended' && !updates.endedAt) {
    updates.endedAt = nowIso;
  }

  try {
    if (mongoose.connection.readyState === 1) {
      const existing = await LiveClassModel.findOne({ id });
      if (!existing) {
        return res.status(404).json({ success: false, message: 'Live class not found.' });
      }
      if (updates.livePdf) {
        updates.livePdf = sanitizeLivePdf(updates.livePdf, existing.livePdf || {});
      }
      const updated = await LiveClassModel.findOneAndUpdate(
        { id },
        { $set: updates },
        { new: true }
      );
      return res.json({ success: true, message: 'Live class updated!', data: updated });
    }
  } catch (err) {
    console.error('LiveClassModel.update error:', err.message);
  }

  const db = getDB();
  if (!db.liveClasses) db.liveClasses = [];
  const idx = db.liveClasses.findIndex(c => c.id === id);
  if (idx < 0) {
    return res.status(404).json({ success: false, message: 'Live class not found.' });
  }
  const existing = db.liveClasses[idx];
  if (updates.livePdf) {
    updates.livePdf = sanitizeLivePdf(updates.livePdf, existing.livePdf || {});
  }
  db.liveClasses[idx] = { ...existing, ...updates };
  saveDB(db);

  res.json({ success: true, message: 'Live class updated!', data: db.liveClasses[idx] });
};

// 5. Fast Live PDF State Sync (currentPage, totalPages, annotations, laserPointer, allowDownload, pinnedNote)
export const updateLivePdfState = async (req, res) => {
  const { id } = req.params;
  const {
    currentPage,
    totalPages,
    annotations,
    laserPointer,
    allowDownload,
    pinnedNote,
    pdfUrl,
    title,
    hasPdf
  } = req.body || {};

  try {
    if (mongoose.connection.readyState === 1) {
      const setObj = { 'livePdf.updatedAt': Date.now() };
      if (currentPage !== undefined) setObj['livePdf.currentPage'] = Math.max(1, Number(currentPage) || 1);
      if (totalPages !== undefined) setObj['livePdf.totalPages'] = Math.max(1, Number(totalPages) || 1);
      if (Array.isArray(annotations)) setObj['livePdf.annotations'] = annotations.slice(-300);
      if (laserPointer !== undefined) setObj['livePdf.laserPointer'] = laserPointer;
      if (allowDownload !== undefined) setObj['livePdf.allowDownload'] = Boolean(allowDownload);
      if (pdfUrl !== undefined) {
        setObj['livePdf.pdfUrl'] = String(pdfUrl || '').trim();
        setObj['livePdf.hasPdf'] = Boolean(hasPdf ?? Boolean(pdfUrl));
      } else if (hasPdf !== undefined) {
        setObj['livePdf.hasPdf'] = Boolean(hasPdf);
      }
      if (title !== undefined) setObj['livePdf.title'] = String(title || '').trim();
      if (pinnedNote !== undefined) setObj.pinnedNote = String(pinnedNote || '').trim();

      const updated = await LiveClassModel.findOneAndUpdate(
        { id },
        { $set: setObj },
        { new: true, projection: { 'livePdf.pdfUrl': 0 } }
      );
      if (!updated) {
        return res.status(404).json({ success: false, message: 'Live class not found.' });
      }
      return res.json({ success: true, data: updated });
    }
  } catch (err) {
    console.error('LivePdfState update error:', err.message);
  }

  const db = getDB();
  const idx = (db.liveClasses || []).findIndex(c => c.id === id);
  if (idx < 0) {
    return res.status(404).json({ success: false, message: 'Live class not found.' });
  }
  const target = db.liveClasses[idx];
  target.livePdf = sanitizeLivePdf(
    {
      ...(target.livePdf || {}),
      ...(currentPage !== undefined ? { currentPage } : {}),
      ...(totalPages !== undefined ? { totalPages } : {}),
      ...(Array.isArray(annotations) ? { annotations } : {}),
      ...(laserPointer !== undefined ? { laserPointer } : {}),
      ...(allowDownload !== undefined ? { allowDownload } : {}),
      ...(pdfUrl !== undefined ? { pdfUrl } : {}),
      ...(title !== undefined ? { title } : {}),
      ...(hasPdf !== undefined ? { hasPdf } : {})
    },
    target.livePdf || {}
  );
  if (pinnedNote !== undefined) {
    target.pinnedNote = String(pinnedNote || '').trim();
  }
  saveDB(db);
  res.json({ success: true, data: target });
};

// 6. Post a Live Class Chat / Doubt Message
export const addLiveChatMessage = async (req, res) => {
  const { id } = req.params;
  const { senderName, senderRole, text } = req.body || {};

  if (!text || !String(text).trim()) {
    return res.status(400).json({ success: false, message: 'Message text is required.' });
  }

  const msg = {
    id: `lchat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    senderName: String(senderName || 'Student').trim().slice(0, 60),
    senderRole: ['teacher', 'staff', 'admin'].includes(senderRole) ? senderRole : 'student',
    text: String(text).trim().slice(0, 500),
    timestamp: new Date().toISOString()
  };

  try {
    if (mongoose.connection.readyState === 1) {
      const updated = await LiveClassModel.findOneAndUpdate(
        { id },
        {
          $push: {
            chatMessages: {
              $each: [msg],
              $slice: -MAX_CHAT_MESSAGES
            }
          }
        },
        { new: true, projection: { chatMessages: 1, id: 1 } }
      );
      if (!updated) {
        return res.status(404).json({ success: false, message: 'Live class not found.' });
      }
      return res.status(201).json({ success: true, data: msg, chatMessages: updated.chatMessages || [] });
    }
  } catch (err) {}

  const db = getDB();
  const target = (db.liveClasses || []).find(c => c.id === id);
  if (!target) {
    return res.status(404).json({ success: false, message: 'Live class not found.' });
  }
  if (!Array.isArray(target.chatMessages)) target.chatMessages = [];
  target.chatMessages.push(msg);
  if (target.chatMessages.length > MAX_CHAT_MESSAGES) {
    target.chatMessages = target.chatMessages.slice(-MAX_CHAT_MESSAGES);
  }
  saveDB(db);

  res.status(201).json({ success: true, data: msg, chatMessages: target.chatMessages });
};

// 7. Delete a Live Class Session
export const deleteLiveClass = async (req, res) => {
  const { id } = req.params;

  try {
    if (mongoose.connection.readyState === 1) {
      await LiveClassModel.deleteOne({ id });
      await LiveSignalModel.deleteMany({ classId: id });
      return res.json({ success: true, message: 'Live class session deleted.' });
    }
  } catch (err) {}

  const db = getDB();
  db.liveClasses = (db.liveClasses || []).filter(c => c.id !== id);
  saveDB(db);
  pruneMemorySignals();
  memorySignals = memorySignals.filter(s => s.classId !== id);

  res.json({ success: true, message: 'Live class session deleted.' });
};

// 8. WebRTC Signaling Endpoints (for In-App Browser Camera/Screen Broadcast)
export const postLiveSignal = async (req, res) => {
  const { id } = req.params;
  const { fromPeerId, toPeerId, type, payload } = req.body || {};

  if (!fromPeerId || !toPeerId || !type) {
    return res.status(400).json({ success: false, message: 'fromPeerId, toPeerId, and type are required.' });
  }

  const signalDoc = {
    id: `sig-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    classId: id,
    fromPeerId: String(fromPeerId),
    toPeerId: String(toPeerId),
    type: String(type),
    payload: payload || null,
    createdAt: Date.now()
  };

  try {
    if (mongoose.connection.readyState === 1) {
      await LiveSignalModel.deleteMany({ createdAt: { $lt: Date.now() - SIGNAL_TTL_MS } });
      await LiveSignalModel.create(signalDoc);
      return res.status(201).json({ success: true, data: signalDoc });
    }
  } catch (err) {}

  pruneMemorySignals();
  memorySignals.push(signalDoc);
  res.status(201).json({ success: true, data: signalDoc });
};

export const getLiveSignals = async (req, res) => {
  const { id } = req.params;
  const { peerId, since } = req.query;
  const sinceTs = Number(since) || 0;

  if (!peerId) {
    return res.status(400).json({ success: false, message: 'peerId query parameter is required.' });
  }

  try {
    if (mongoose.connection.readyState === 1) {
      const cutoff = Math.max(sinceTs, Date.now() - SIGNAL_TTL_MS);
      const signals = await LiveSignalModel.find({
        classId: id,
        toPeerId: String(peerId),
        createdAt: { $gt: cutoff }
      }).sort({ createdAt: 1 });
      return res.json({ success: true, data: signals });
    }
  } catch (err) {}

  pruneMemorySignals();
  const cutoff = Math.max(sinceTs, Date.now() - SIGNAL_TTL_MS);
  const signals = memorySignals.filter(
    s => s.classId === id && s.toPeerId === String(peerId) && s.createdAt > cutoff
  );
  res.json({ success: true, data: signals });
};
