import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';

import os from 'os';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
// In Vercel serverless (AWS Lambda), /var/task is read-only; use /tmp which is writable
const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.NODE_ENV === 'production');
const DB_FILE = isServerless 
  ? path.join(os.tmpdir(), 'lcc_store.json')
  : path.join(__dirname, '../data/store.json');
const DEFAULT_SEED_FILE = path.join(__dirname, '../data/store.json');

// Mongoose Models Schemas
const UserSchema = new mongoose.Schema({
  id: String,
  name: String,
  email: { type: String, unique: true },
  phone: String,
  passwordHash: String,
  role: { type: String, default: 'student' },
  branch: String,
  designation: String,
  targetClass: String,
  enrolledCourses: [String],
  courseProgress: { type: mongoose.Schema.Types.Mixed, default: {} },
  quizScores: { type: mongoose.Schema.Types.Mixed, default: {} },
  createdAt: { type: Date, default: Date.now },
  isActive: { type: Boolean, default: true }
}, { strict: false });

const CourseSchema = new mongoose.Schema({
  id: String,
  title: String,
  category: String,
  targetClass: String,
  duration: String,
  fee: Number,
  discountFee: Number,
  rating: Number,
  enrolledCount: Number,
  instructor: String,
  image: String,
  badge: String,
  features: [String],
  description: String,
  syllabusHighlights: [String],
  isPaid: { type: Boolean, default: true },
  schedule: String,
  whatsappRedirectUrl: String,
  privatePlaylistUrl: String,
  razorpayKeyId: String
}, { strict: false });

const StudyMaterialSchema = new mongoose.Schema({
  id: String,
  title: String,
  category: String,
  targetClass: String,
  subject: String,
  chapter: String,
  pages: Number,
  downloadUrl: String,
  googleDriveUrl: String,
  isGoogleDrive: { type: Boolean, default: false },
  isPremium: Boolean,
  fileType: String,
  dateAdded: String,
  downloadsCount: { type: Number, default: 0 },
  previewContent: String
}, { strict: false });

const VideoSchema = new mongoose.Schema({
  id: String,
  title: String,
  youtubeUrl: String,
  videoUrl: String,
  platform: { type: String, default: 'youtube' },
  videoId: String,
  youtubeId: String,
  thumbnail: String,
  duration: String,
  views: String,
  subject: String,
  targetClass: String,
  playlistName: { type: String, default: '' },
  instructor: String,
  isPublished: { type: Boolean, default: true },
  isFeatured: { type: Boolean, default: true },
  dateAdded: String
}, { strict: false });

const NoticeSchema = new mongoose.Schema({
  id: String,
  title: String,
  category: String,
  date: String,
  isImportant: Boolean,
  badgeText: String,
  description: String
}, { strict: false });

const GallerySchema = new mongoose.Schema({
  id: String,
  title: String,
  description: String,
  category: String,
  imageUrl: String,
  date: String
}, { strict: false });

const InstagramSchema = new mongoose.Schema({
  id: String,
  imageUrl: String,
  caption: String,
  title: String,
  likes: mongoose.Schema.Types.Mixed,
  comments: mongoose.Schema.Types.Mixed,
  postUrl: String,
  timestamp: String,
  date: String,
  type: { type: String, default: 'post' }
}, { strict: false });

const SyllabusSchema = new mongoose.Schema({
  id: String,
  targetClass: String,
  subject: String,
  examBoard: String,
  totalMarks: Number,
  academicYear: String,
  pdfUrl: String,
  chapters: [{
    name: String,
    subtopics: [String],
    weightage: String,
    estimatedHours: Number
  }]
}, { strict: false });

const AdSchema = new mongoose.Schema({
  id: String,
  title: String,
  description: String,
  imageUrl: String,
  destinationUrl: String,
  placement: String,
  badge: String,
  isActive: { type: Boolean, default: true },
  priority: { type: Number, default: 1 },
  startDate: String,
  endDate: String,
  clicks: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
}, { strict: false });

const ReviewSchema = new mongoose.Schema({
  id: String,
  studentName: String,
  studentClass: String,
  rating: Number,
  comment: String,
  status: { type: String, default: 'approved' },
  date: String
}, { strict: false });

const SocialLinkSchema = new mongoose.Schema({
  id: String,
  platform: String,
  label: String,
  url: String,
  isEnabled: { type: Boolean, default: true }
}, { strict: false });

const SettingSchema = new mongoose.Schema({
  instituteName: String,
  shortName: { type: String, default: 'L.C.C.' },
  instituteTagline: { type: String, default: 'Learning Coaching Center' },
  logoUrl: { type: String, default: './logo.jpg' },
  faviconUrl: { type: String, default: './logo.jpg' },
  directorName: String,
  contactPhone: String,
  contactEmail: String,
  contactAddress: String,
  googleMapsEmbedUrl: { type: String, default: '' },
  emergencyAlertText: String,
  noticeTickerSpeed: String,
  heroBadgeText: String,
  allowStudentReviews: Boolean,
  maintenanceMode: Boolean,
  razorpayKeyId: { type: String, default: 'rzp_live_TbWh7wBlq0NQuz' },
  defaultWhatsappRedirectUrl: String,
  defaultPlaylistRedirectUrl: String,
  heroPosterUrl: String,
  directorPhotoUrl: String,
  visualOverrides: { type: mongoose.Schema.Types.Mixed, default: {} },
  sectionOrder: { type: [String], default: [] },
  heroColumnsOrder: { type: [String], default: [] },
  headerOrder: { type: [String], default: [] },
  enableScreenshotProtection: { type: Boolean, default: true }
}, { strict: false });

const InquirySchema = new mongoose.Schema({
  id: String,
  studentName: String,
  parentName: String,
  phone: String,
  email: String,
  currentClass: String,
  targetCourse: String,
  message: String,
  date: String,
  status: { type: String, default: 'New' }
});

const TransactionSchema = new mongoose.Schema({
  id: String,
  studentName: String,
  studentEmail: String,
  studentPhone: String,
  courseId: String,
  courseName: String,
  amount: Number,
  paymentMethod: String,
  date: String,
  status: { type: String, default: 'Completed' },
  utrNumber: String,
  razorpayPaymentId: String,
  razorpayOrderId: String,
  razorpaySignature: String,
  isVerified: { type: Boolean, default: false },
  secureToken: String,
  verifiedAt: String
});

const StaffAttendanceSchema = new mongoose.Schema({
  id: String,
  staffId: String,
  staffName: String,
  staffEmail: String,
  branch: String,
  date: String,
  status: { type: String, default: 'Present' }, // 'Present' | 'Absent' | 'On Leave'
  reason: { type: String, default: '' },
  checkInTime: { type: String, default: 'N/A' },
  createdAt: { type: Date, default: Date.now }
}, { strict: false });

const BranchAdmissionSchema = new mongoose.Schema({
  id: String,
  studentName: String,
  parentName: String,
  phone: String,
  email: String,
  targetClass: String,
  courseName: String,
  branch: String,
  assignedTeacherId: String,
  assignedTeacherName: String,
  admissionType: { type: String, default: 'Enrolled' }, // 'Enrolled' | 'Visited'
  feesPaid: { type: Number, default: 0 },
  notes: String,
  date: String,
  status: { type: String, default: 'Active' },
  createdAt: { type: Date, default: Date.now }
}, { strict: false });

const TeacherTaskSchema = new mongoose.Schema({
  id: String,
  title: String,
  description: String,
  assignedToStaffId: String,
  assignedToStaffName: String,
  dueDate: String,
  priority: { type: String, default: 'Normal' },
  status: { type: String, default: 'Pending' }, // 'Pending' | 'Completed'
  reportNote: { type: String, default: '' },
  submittedAt: String,
  createdAt: { type: Date, default: Date.now }
}, { strict: false });

const StudentAttendanceSchema = new mongoose.Schema({
  id: String,
  studentId: String,
  studentName: String,
  teacherId: String,
  branch: String,
  date: String,
  status: { type: String, default: 'Present' }, // 'Present' | 'Absent' | 'On Leave'
  reason: { type: String, default: '' },
  recordedAt: { type: Date, default: Date.now }
}, { strict: false });

const StaffLeaveSchema = new mongoose.Schema({
  id: String,
  staffId: String,
  staffName: String,
  staffEmail: String,
  branch: String,
  startDate: String,
  endDate: String,
  leaveType: { type: String, default: 'On Leave' }, // 'Absent' | 'On Leave' | 'Emergency Off'
  reason: { type: String, default: '' },
  substituteStaffId: { type: String, default: '' },
  substituteStaffName: { type: String, default: '' },
  status: { type: String, default: 'Pending' }, // 'Pending' | 'Approved' | 'Rejected'
  adminNote: { type: String, default: '' },
  reviewedBy: { type: String, default: '' },
  reviewedAt: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now }
}, { strict: false });

const HolidaySchema = new mongoose.Schema({
  id: String,
  date: String,
  endDate: String,
  title: String,
  type: { type: String, default: 'Holiday' }, // 'Holiday' | 'Half Day' | 'Exam Off'
  branch: { type: String, default: 'All Branches' },
  createdBy: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now }
}, { strict: false });

const LiveClassSchema = new mongoose.Schema({
  id: String,
  title: String,
  subject: String,
  targetClass: { type: String, default: 'All Students' },
  branch: { type: String, default: 'Palahipatti Main Campus (Sindhora Rd)' },
  teacherId: String,
  teacherName: String,
  status: { type: String, default: 'live' }, // 'live' | 'scheduled' | 'ended'
  streamType: { type: String, default: 'youtube' }, // 'youtube' | 'webrtc' | 'meet' | 'direct_url' | 'pdf_only'
  streamUrl: { type: String, default: '' },
  pinnedNote: { type: String, default: '' },
  scheduledAt: { type: String, default: '' },
  startedAt: { type: String, default: '' },
  endedAt: { type: String, default: '' },
  livePdf: {
    hasPdf: { type: Boolean, default: false },
    materialId: { type: String, default: '' },
    title: { type: String, default: '' },
    pdfUrl: { type: String, default: '' },
    totalPages: { type: Number, default: 1 },
    currentPage: { type: Number, default: 1 },
    allowDownload: { type: Boolean, default: true },
    publishedToVault: { type: Boolean, default: false },
    annotations: { type: [mongoose.Schema.Types.Mixed], default: [] },
    laserPointer: { type: mongoose.Schema.Types.Mixed, default: null },
    updatedAt: { type: Number, default: 0 }
  },
  chatMessages: { type: [mongoose.Schema.Types.Mixed], default: [] },
  createdAt: { type: Date, default: Date.now }
}, { strict: false });

const LiveSignalSchema = new mongoose.Schema({
  id: String,
  classId: String,
  fromPeerId: String,
  toPeerId: String,
  type: String, // 'viewer-join' | 'offer' | 'answer' | 'ice' | 'broadcaster-ready'
  payload: mongoose.Schema.Types.Mixed,
  createdAt: { type: Number, default: () => Date.now() }
}, { strict: false });

export const UserModel = mongoose.models.User || mongoose.model('User', UserSchema);
export const CourseModel = mongoose.models.Course || mongoose.model('Course', CourseSchema);
export const StudyMaterialModel = mongoose.models.StudyMaterial || mongoose.model('StudyMaterial', StudyMaterialSchema);
export const VideoModel = mongoose.models.Video || mongoose.model('Video', VideoSchema);
export const NoticeModel = mongoose.models.Notice || mongoose.model('Notice', NoticeSchema);
export const GalleryModel = mongoose.models.Gallery || mongoose.model('Gallery', GallerySchema);
export const InstagramModel = mongoose.models.Instagram || mongoose.model('Instagram', InstagramSchema);
export const SyllabusModel = mongoose.models.Syllabus || mongoose.model('Syllabus', SyllabusSchema);
export const AdModel = mongoose.models.Ad || mongoose.model('Ad', AdSchema);
export const ReviewModel = mongoose.models.Review || mongoose.model('Review', ReviewSchema);
export const SocialLinkModel = mongoose.models.SocialLink || mongoose.model('SocialLink', SocialLinkSchema);
export const SettingModel = mongoose.models.Setting || mongoose.model('Setting', SettingSchema);
export const InquiryModel = mongoose.models.Inquiry || mongoose.model('Inquiry', InquirySchema);
export const TransactionModel = mongoose.models.Transaction || mongoose.model('Transaction', TransactionSchema);
export const StaffAttendanceModel = mongoose.models.StaffAttendance || mongoose.model('StaffAttendance', StaffAttendanceSchema);
export const BranchAdmissionModel = mongoose.models.BranchAdmission || mongoose.model('BranchAdmission', BranchAdmissionSchema);
export const TeacherTaskModel = mongoose.models.TeacherTask || mongoose.model('TeacherTask', TeacherTaskSchema);
export const StudentAttendanceModel = mongoose.models.StudentAttendance || mongoose.model('StudentAttendance', StudentAttendanceSchema);
export const StaffLeaveModel = mongoose.models.StaffLeave || mongoose.model('StaffLeave', StaffLeaveSchema);
export const HolidayModel = mongoose.models.Holiday || mongoose.model('Holiday', HolidaySchema);
export const LiveClassModel = mongoose.models.LiveClass || mongoose.model('LiveClass', LiveClassSchema);
export const LiveSignalModel = mongoose.models.LiveSignal || mongoose.model('LiveSignal', LiveSignalSchema);

// Full Comprehensive Seed Dataset (Matches 100% of Frontend Needs)
const defaultData = {
  users: [
    {
      id: 'usr-admin',
      name: 'Aman Singh Gautam (Director)',
      email: 'admin@lcc.edu',
      phone: '+919250703092',
      passwordHash: bcrypt.hashSync(process.env.ADMIN_INITIAL_PASSWORD || 'AmanLCC@2026!', 10),
      role: 'admin',
      targetClass: 'Admin',
      createdAt: new Date().toISOString(),
      isActive: true
    }
  ],
  courses: [
    {
      id: 'c-1-5',
      title: 'Junior Champs: Class 1 to 5 Foundation',
      category: 'primary',
      targetClass: 'Class 1-5',
      duration: 'Full Academic Year',
      fee: 4500,
      discountFee: 2999,
      rating: 4.9,
      enrolledCount: 0,
      instructor: 'Aman Singh Gautam & LCC Faculty',
      image: 'https://images.unsplash.com/photo-1509062522246-3755977927d7?w=800&auto=format&fit=crop&q=80',
      badge: 'Popular Foundation',
      features: ['Maths, EVS, English & Hindi', 'Daily Activity Worksheets', 'Concept Building & Mental Maths', 'Personal Attention (Max 15/batch)'],
      description: 'A nurturing foundational program designed to build strong cognitive, arithmetic, and linguistic skills for young learners with play-way methodology.',
      isPaid: true,
      schedule: 'Mon - Fri | 3:30 PM - 5:00 PM'
    },
    {
      id: 'c-6-8',
      title: 'Middle School Mastery: Class 6 to 8',
      category: 'middle',
      targetClass: 'Class 6-8',
      duration: 'Full Academic Year',
      fee: 6500,
      discountFee: 4499,
      rating: 4.8,
      enrolledCount: 0,
      instructor: 'LCC Faculty Team',
      image: 'https://images.unsplash.com/photo-1427504494785-3a9ca7044f45?w=800&auto=format&fit=crop&q=80',
      badge: 'Core Strong',
      features: ['Mathematics, Science, SST & English', 'Chapter Practice Sheets & Weekly Tests', 'Olympiad & NTSE Orientation', 'Doubt Solving Clinics'],
      description: 'Comprehensive subject mastery for middle school students, bridging school curriculum with advanced logical reasoning.',
      isPaid: true,
      schedule: 'Mon - Sat | 4:00 PM - 6:00 PM'
    },
    {
      id: 'c-9-10',
      title: 'Board Exam Ace: Class 9 & 10 Target 95%+',
      category: 'secondary',
      targetClass: 'Class 9-10',
      duration: 'Full Academic Year + Crash Revision',
      fee: 9500,
      discountFee: 6999,
      rating: 5.0,
      enrolledCount: 0,
      instructor: 'Aman Singh Gautam (Managing Director) & Senior Mentors',
      image: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=800&auto=format&fit=crop&q=80',
      badge: 'Topper Choice',
      features: ['CBSE & State Board Syllabus Mastery', '10 Years PYQs with Model Solutions', '5 Full-length Mock Board Exams', 'Answer Writing Skill Workshop'],
      description: 'Our flagship board preparation program renowned for producing district toppers year after year with precise pedagogy and test series.',
      isPaid: true,
      schedule: 'Mon - Sat | 5:00 PM - 7:30 PM'
    },
    {
      id: 'c-11-12-sci',
      title: 'Class 11 & 12 Science (PCM / PCB) + Target Boards',
      category: 'senior',
      targetClass: 'Class 11-12',
      duration: '1 & 2 Year Target Program',
      fee: 14500,
      discountFee: 9999,
      rating: 4.9,
      enrolledCount: 0,
      instructor: 'Aman Singh Gautam & Senior Mentors',
      image: 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=800&auto=format&fit=crop&q=80',
      badge: 'Rankers Batch',
      features: ['Physics, Chemistry, Maths & Biology', 'Formula Booklets & Derivation Guides', 'Competitive Exam Foundation (JEE/NEET/CUET)', '1-on-1 Mentorship & Test Analysis'],
      description: 'Rigorous conceptual coaching for senior secondary students aiming for top board percentages and strong competitive readiness.',
      isPaid: true,
      schedule: 'Daily | 6:00 AM - 8:30 AM & 6:00 PM - 8:30 PM'
    },
    {
      id: 'c-computer-diploma',
      title: 'Master Computer Diploma (DCA / ADCA / Tally Prime)',
      category: 'computer',
      targetClass: 'All Students & Job Aspirants',
      duration: '6 Months / 1 Year Certificate',
      fee: 7000,
      discountFee: 4999,
      rating: 4.9,
      enrolledCount: 0,
      instructor: 'LCC Computer Faculty Team',
      image: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800&auto=format&fit=crop&q=80',
      badge: 'Govt. Recognized Diploma',
      features: ['100% Practical Lab Training (1:1 PC)', 'MS Office, Word, Excel, PowerPoint', 'Tally Prime with GST & Accounting', 'Job Placement Support'],
      description: 'Empower yourself with high-demand digital and computational skills. Includes practical lab exposure, projects, and verifiable certification.',
      isPaid: true,
      schedule: 'Flexible Batches (Morning / Evening / Weekend)'
    },
    {
      id: 'c-english-fluency',
      title: 'Spoken English & Public Speaking Masterclass',
      category: 'spoken',
      targetClass: 'Open for All Age Groups',
      duration: '3 Months Intensive Bootcamp',
      fee: 4000,
      discountFee: 2499,
      rating: 4.8,
      enrolledCount: 0,
      instructor: 'Aman Singh Gautam & Communication Faculty',
      image: 'https://images.unsplash.com/photo-1577495508048-b635879837f1?w=800&auto=format&fit=crop&q=80',
      badge: 'Confidence Booster',
      features: ['Daily Group Discussions & Debates', 'Accent & Vocabulary Enhancement', 'Hesitation Removal & Stage Speech', 'Interview & Resume Prep'],
      description: 'Overcome fear and hesitation. Speak fluent, confident English in public, school, college, and professional job interviews.',
      isPaid: true,
      schedule: 'Mon - Fri | 7:00 PM - 8:15 PM'
    }
  ],
  studyMaterials: [
    {
      id: 'mat-good-manners',
      title: 'Good Manners and Social Etiquette',
      category: 'pdf_notes',
      targetClass: 'Class 1–12',
      subject: 'Spoken English & Moral Values',
      chapter: 'Personality Development',
      pages: 2,
      downloadUrl: './assets/sample_notes.pdf',
      isPremium: false,
      fileType: 'pdf',
      dateAdded: '2026-09-20',
      downloadsCount: 120,
      previewContent: 'Essential manners, polite phrases, greeting protocols, and social etiquette guidelines for students.'
    },
    {
      id: 'mat-vocabulary-list',
      title: 'Vocabulary List',
      category: 'pdf_notes',
      targetClass: 'Spoken English',
      subject: 'English Fluency',
      chapter: 'Daily Vocabulary',
      pages: 2,
      downloadUrl: './assets/sample_notes.pdf',
      isPremium: false,
      fileType: 'pdf',
      dateAdded: '2026-09-20',
      downloadsCount: 95,
      previewContent: 'Comprehensive theoretical notes, formula derivations, and board sample questions.'
    }
  ],
  videos: [
    {
      id: 'v-1791690905080',
      title: 'Why do we need Constitution',
      subject: 'Civics & Indian Constitution',
      targetClass: 'Class 1–12',
      duration: '01:00',
      youtubeUrl: 'https://youtube.com/shorts/65m6YcL0HjE?si=E6Zu-KORO1JrtbKc',
      platform: 'youtube',
      videoId: '65m6YcL0HjE',
      thumbnail: 'https://img.youtube.com/vi/65m6YcL0HjE/hqdefault.jpg',
      instructor: 'Aman Singh Gautam (Director)',
      views: '150 views',
      isFeatured: true
    },
    {
      id: 'v-1789836144774',
      title: 'This That Detail explaination',
      subject: 'Spoken English & Grammar',
      targetClass: 'Class 1–12',
      duration: '12:45',
      youtubeUrl: 'https://www.youtube.com/watch?v=t1a9Kmd_cS8',
      platform: 'youtube',
      videoId: 't1a9Kmd_cS8',
      thumbnail: 'https://img.youtube.com/vi/t1a9Kmd_cS8/hqdefault.jpg',
      instructor: 'Aman Singh Gautam (Director)',
      views: '230 views',
      isFeatured: true
    }
  ],
  notices: [
    {
      id: 'not-1',
      title: 'Admission Open for Session 2026-2027 (Scholarship Test on Sunday)',
      date: '2026-08-20',
      category: 'admission',
      description: 'Admissions are now open for Classes 1 to 12, Computer DCA/ADCA, and Spoken English. Early bird scholarship test offers up to 50% discount on tuition fees.',
      isImportant: true,
      badgeText: 'ADMISSIONS OPEN'
    },
    {
      id: 'not-2',
      title: 'Class 10 & 12 Pre-Board Mock Exam Schedule Released',
      date: '2026-08-18',
      category: 'exam',
      description: 'The Phase-1 Mock Board Examination will commence from 5th September. Timing: 9:00 AM to 12:15 PM.',
      isImportant: true,
      badgeText: 'EXAM ALERT'
    }
  ],
  gallery: [
    {
      id: 'gal-1',
      title: 'Annual Felicitation & Merit Award Ceremony 2026',
      category: 'toppers',
      imageUrl: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=800&auto=format&fit=crop&q=80',
      date: 'July 2026',
      description: 'Awarding gold medals and scholarships to 10th and 12th board state rankers.'
    },
    {
      id: 'gal-2',
      title: 'Interactive Smart Classroom in Session',
      category: 'classroom',
      imageUrl: 'https://images.unsplash.com/photo-1509062522246-3755977927d7?w=800&auto=format&fit=crop&q=80',
      date: 'August 2026',
      description: 'Modern digital smart boards making concepts vivid and clear.'
    },
    {
      id: 'gal-3',
      title: 'High-Tech DCA Computer & Tally Lab',
      category: 'lab',
      imageUrl: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800&auto=format&fit=crop&q=80',
      date: 'August 2026',
      description: 'Dedicated high-speed PC workstations with real-world accounting software.'
    }
  ],
  instagramPosts: [
    {
      id: 'ig-1',
      imageUrl: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=800&auto=format&fit=crop&q=80',
      caption: 'Celebration of District Toppers at L.C.C. Annual Felicitation Day! Proud moments ❤️🎉',
      likes: 1420,
      comments: 88,
      postUrl: 'https://instagram.com/lcc_coaching_official',
      timestamp: '2 days ago'
    },
    {
      id: 'ig-2',
      imageUrl: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800&auto=format&fit=crop&q=80',
      caption: 'Hands-on practical session in our advanced computer lab! Students mastering Tally Prime & GST Billing. 💻✨',
      likes: 980,
      comments: 42,
      postUrl: 'https://instagram.com/lcc_coaching_official',
      timestamp: '4 days ago'
    },
    {
      id: 'ig-3',
      imageUrl: 'https://images.unsplash.com/photo-1577495508048-b635879837f1?w=800&auto=format&fit=crop&q=80',
      caption: 'Spoken English stage debate on "AI in Modern Education" by Aman Singh Gautam. Great energy in class today! 🔥🎙️',
      likes: 1250,
      comments: 67,
      postUrl: 'https://instagram.com/lcc_coaching_official',
      timestamp: '1 week ago'
    }
  ],
  syllabus: [
    {
      id: 'syl-10-sci',
      targetClass: 'Class 10',
      subject: 'Science',
      examBoard: 'CBSE & State Board',
      totalMarks: 100,
      academicYear: '2026-2027',
      pdfUrl: '#',
      chapters: [
        { name: 'Chemical Reactions and Equations', subtopics: ['Types of Reactions', 'Balancing Equations', 'Corrosion & Rancidity'], weightage: '6 Marks', estimatedHours: 12 },
        { name: 'Acids, Bases and Salts', subtopics: ['pH Scale', 'Indicators', 'Salts Preparation'], weightage: '6 Marks', estimatedHours: 10 },
        { name: 'Metals and Non-Metals', subtopics: ['Reactivity Series', 'Ionic Bonds', 'Metallurgy'], weightage: '7 Marks', estimatedHours: 14 }
      ]
    },
    {
      id: 'syl-10-maths',
      targetClass: 'Class 10',
      subject: 'Mathematics',
      examBoard: 'CBSE & State Board',
      totalMarks: 100,
      academicYear: '2026-2027',
      pdfUrl: '#',
      chapters: [
        { name: 'Real Numbers', subtopics: ['Fundamental Theorem of Arithmetic', 'Irrationality Proofs'], weightage: '6 Marks', estimatedHours: 8 },
        { name: 'Polynomials', subtopics: ['Geometrical Meaning of Zeroes', 'Relationship of Coefficients'], weightage: '4 Marks', estimatedHours: 8 },
        { name: 'Trigonometry', subtopics: ['Trigonometric Ratios', 'Standard Angles (0-90)', 'Trigonometric Identities'], weightage: '12 Marks', estimatedHours: 18 }
      ]
    }
  ],
  ads: [
    {
      id: 'ad-hero-1',
      title: '🎯 Special 75% Early-Bird Scholarship Test (2026–27 Batch)',
      description: 'Register for Sunday All-India Merit Assessment & Win up to 100% Tuition Fee Waiver.',
      imageUrl: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=1200&auto=format&fit=crop&q=80',
      destinationUrl: '#admission-section',
      placement: 'hero_top',
      badge: 'PROMOTED • ADMISSION 2026',
      isActive: true,
      priority: 1,
      clicks: 142
    },
    {
      id: 'ad-vault-1',
      title: '💻 Complete Tally Prime + GST Pro Master Certification Kit',
      description: 'Get ISO certified Diploma with 100% hands-on live project accounting training.',
      imageUrl: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800&auto=format&fit=crop&q=80',
      destinationUrl: '#courses-section',
      placement: 'study_vault',
      badge: 'SPONSORED DIPLOMA',
      isActive: true,
      priority: 2,
      clicks: 89
    },
    {
      id: 'ad-feed-1',
      title: '🗣️ English Fluency & Stage Public Speaking Bootcamp',
      description: 'Overcome stage fright in 30 days with daily interactive GD sessions led by Aman Singh Gautam.',
      imageUrl: 'https://images.unsplash.com/photo-1577495508048-b635879837f1?w=800&auto=format&fit=crop&q=80',
      destinationUrl: '#courses-section',
      placement: 'between_sections',
      badge: 'FEATURED PROGRAM',
      isActive: true,
      priority: 3,
      clicks: 67
    }
  ],
  reviews: [
    {
      id: 'rev-1',
      studentName: 'Rohan Gupta',
      studentClass: 'Class 10 (Scored 98.4%)',
      rating: 5,
      comment: 'Aman Sir’s mathematics doubt clinics changed everything for me. His formula derivation sheets made trigonometry so simple!',
      status: 'approved',
      date: '2026-08-14'
    },
    {
      id: 'rev-2',
      studentName: 'Simran Kaur',
      studentClass: 'Computer DCA Diploma Scholar',
      rating: 5,
      comment: 'The 1:1 computer lab practice at L.C.C. gave me hands-on skills in Tally and Excel. I got my first accountant job right after my diploma.',
      status: 'approved',
      date: '2026-08-11'
    }
  ],
  socialLinks: [
    { id: 'soc-yt', platform: 'youtube', label: 'YouTube Channel', url: 'https://youtube.com/@lcc-coaching', isEnabled: true },
    { id: 'soc-ig', platform: 'instagram', label: 'Instagram Handle', url: 'https://instagram.com/lcc_coaching_official', isEnabled: true },
    { id: 'soc-wa', platform: 'whatsapp', label: 'WhatsApp Official Helpdesk', url: 'https://wa.me/919250703092', isEnabled: true },
    { id: 'soc-fb', platform: 'facebook', label: 'Facebook Page', url: 'https://facebook.com/lcc.coaching', isEnabled: true }
  ],
  settings: {
    instituteName: 'Learning Coaching Center (L.C.C.)',
    shortName: 'L.C.C.',
    instituteTagline: 'Learning Coaching Center',
    logoUrl: './logo.jpg',
    faviconUrl: './logo.jpg',
    directorName: 'Aman Singh Gautam',
    directorPhotoUrl: './assets/founder.png',
    contactPhone: '+91 9250703092',
    contactEmail: 'admissions@lcc.edu',
    contactAddress: 'Palahipatti, Varanasi, Sindhora Road — Near Union Bank',
    emergencyAlertText: 'Admissions Open for Session 2026-2027 (Scholarship Test on Sunday)',
    noticeTickerSpeed: 'normal',
    heroBadgeText: "INDIA'S TOP RATED COACHING & EDTECH",
    allowStudentReviews: true,
    maintenanceMode: false,
    razorpayKeyId: process.env.RAZORPAY_KEY_ID || 'rzp_live_TbWh7wBlq0NQuz'
  },
  inquiries: [],
  branchAdmissions: [],
  staffAttendance: [],
  staffLeaves: [],
  holidays: [],
  teacherTasks: [],
  studentAttendance: [],
  liveClasses: []
};

// In-memory cache fallback for serverless execution
let memoryDB = null;

// Initialize DB file fallback safely without throwing on read-only environments
export const initStorage = () => {
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      memoryDB = JSON.parse(raw);
      return;
    }
    // Check if default seed file exists
    if (fs.existsSync(DEFAULT_SEED_FILE)) {
      const raw = fs.readFileSync(DEFAULT_SEED_FILE, 'utf8');
      memoryDB = JSON.parse(raw);
    } else {
      memoryDB = { ...defaultData };
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(memoryDB, null, 2), 'utf8');
  } catch (err) {
    // If filesystem write fails, keep memory cache safe
    if (!memoryDB) memoryDB = { ...defaultData };
  }
};

initStorage();

const DEFAULT_ATLAS_URI = 'mongodb+srv://rebelrebel766_db_user:TeJziU1lXTZS3nru@cluster0.n6izs7f.mongodb.net/lcc_coaching?retryWrites=true&w=majority';

// Cached Mongoose connection promise for serverless functions (Vercel)
let cachedPromise = null;
export let lastMongoError = null;

// Connect to Online MongoDB Atlas with cached connection for Serverless
export const connectOnlineMongoDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return true;
  }

  const mongoUri = process.env.MONGODB_URI || DEFAULT_ATLAS_URI;

  if (!cachedPromise) {
    const opts = {
      serverSelectionTimeoutMS: 7000,
      connectTimeoutMS: 7000,
      socketTimeoutMS: 20000,
      maxPoolSize: 5,
      minPoolSize: 0,
      family: 4,
      bufferCommands: false
    };

    const connectWithRetry = async () => {
      try {
        return await mongoose.connect(mongoUri, opts);
      } catch (firstErr) {
        await new Promise(r => setTimeout(r, 400));
        return await mongoose.connect(mongoUri, opts);
      }
    };

    cachedPromise = connectWithRetry()
      .then(async (m) => {
        lastMongoError = null;
        console.log('🍃 [ONLINE CLOUD MONGODB] Connected successfully to MongoDB Atlas Cloud Database!');
        try {
          // Fast check: skip 15 serial seed queries on already-initialized cluster
          const settingsCount = await SettingModel.estimatedDocumentCount();
          if (settingsCount === 0) {
            const collectionsToCheck = [
              { model: UserModel, data: defaultData.users, name: 'users' },
              { model: CourseModel, data: defaultData.courses, name: 'courses' },
              { model: StudyMaterialModel, data: defaultData.studyMaterials, name: 'studyMaterials' },
              { model: VideoModel, data: defaultData.videos, name: 'videos' },
              { model: NoticeModel, data: defaultData.notices, name: 'notices' },
              { model: GalleryModel, data: defaultData.gallery, name: 'gallery' },
              { model: InstagramModel, data: defaultData.instagramPosts, name: 'instagramPosts' },
              { model: SyllabusModel, data: defaultData.syllabus, name: 'syllabus' },
              { model: AdModel, data: defaultData.ads, name: 'ads' },
              { model: ReviewModel, data: defaultData.reviews, name: 'reviews' },
              { model: SocialLinkModel, data: defaultData.socialLinks, name: 'socialLinks' }
            ];

            await Promise.all(collectionsToCheck.map(async (item) => {
              try {
                const count = await item.model.estimatedDocumentCount();
                if (count === 0 && item.data && item.data.length > 0) {
                  await item.model.insertMany(item.data);
                }
              } catch (colErr) {}
            }));

            try {
              await SettingModel.create(defaultData.settings);
            } catch (setErr) {}
          }
        } catch (seedErr) {
          console.warn('⚠️ Seed check note:', seedErr.message);
        }
        return m;
      })
      .catch((err) => {
        lastMongoError = err?.message || 'Unknown MongoDB connection error';
        cachedPromise = null;
        console.warn('⚠️ [ONLINE MONGODB] Could not connect to MongoDB Atlas:', lastMongoError);
        return null;
      });
  }

  try {
    const conn = await cachedPromise;
    return Boolean(conn && mongoose.connection.readyState === 1);
  } catch (err) {
    cachedPromise = null;
    return false;
  }
};

export const getDB = () => {
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      memoryDB = JSON.parse(raw);
      return memoryDB;
    }
  } catch (err) {}
  return memoryDB || defaultData;
};

export const saveDB = (data) => {
  memoryDB = data;
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    // Gracefully handle read-only filesystems in serverless without crashing
  }
};
