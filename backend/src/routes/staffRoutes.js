import express from 'express';
import {
  getStaffList,
  createStaff,
  resetStaffPassword,
  getAttendance,
  markAttendance,
  getAdmissions,
  createAdmission,
  deleteAdmission,
  getDashboardStats,
  getTeacherTasks,
  createTeacherTask,
  submitTeacherTaskReport,
  getStudentAttendance,
  markStudentAttendance,
  updateStaff,
  deleteStaff,
  getStaffLeaves,
  createStaffLeave,
  reviewStaffLeave,
  deleteStaffLeave,
  getHolidays,
  createHoliday,
  deleteHoliday
} from '../controllers/staffController.js';
import { requireAdmin, requireStaffOrAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

// Staff accounts & directory (Admin only for creation/modifications)
router.get('/', requireStaffOrAdmin, getStaffList);
router.post('/', requireAdmin, createStaff);
router.put('/:id', requireAdmin, updateStaff);
router.delete('/:id', requireAdmin, deleteStaff);
router.post('/reset-password', requireAdmin, resetStaffPassword);

// Staff Attendance
router.get('/attendance', requireStaffOrAdmin, getAttendance);
router.post('/attendance', requireStaffOrAdmin, markAttendance);

// Student Branch Admissions & Visits
router.get('/admissions', requireStaffOrAdmin, getAdmissions);
router.post('/admissions', requireStaffOrAdmin, createAdmission);
router.delete('/admissions/:id', requireAdmin, deleteAdmission);

// Consolidated Dashboard & Stats for Admin and Branch Analytics
router.get('/stats', requireStaffOrAdmin, getDashboardStats);

// Tasks & Work Reports
router.get('/tasks', requireStaffOrAdmin, getTeacherTasks);
router.post('/tasks', requireStaffOrAdmin, createTeacherTask);
router.post('/tasks/report', requireStaffOrAdmin, submitTeacherTaskReport);

// Student Daily Attendance & Leaves
router.get('/student-attendance', requireStaffOrAdmin, getStudentAttendance);
router.post('/student-attendance', requireStaffOrAdmin, markStudentAttendance);

// Teacher Leaves, Substitutes & Holiday Calendar
router.get('/leaves', requireStaffOrAdmin, getStaffLeaves);
router.post('/leaves', requireStaffOrAdmin, createStaffLeave);
router.patch('/leaves/:id', requireAdmin, reviewStaffLeave);
router.delete('/leaves/:id', requireStaffOrAdmin, deleteStaffLeave);

router.get('/holidays', getHolidays);
router.post('/holidays', requireAdmin, createHoliday);
router.delete('/holidays/:id', requireAdmin, deleteHoliday);

export default router;
