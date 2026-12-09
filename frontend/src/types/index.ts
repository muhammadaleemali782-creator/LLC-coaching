export type ColorTheme = 'cobalt' | 'emerald' | 'purple' | 'sunset' | 'midnight';

export type CourseCategory = string;

export interface Course {
  id: string;
  title: string;
  category: CourseCategory;
  targetClass: string;
  duration: string;
  fee: number;
  discountFee: number;
  rating: number;
  enrolledCount: number;
  instructor: string;
  image: string;
  badge?: string;
  features: string[];
  description: string;
  syllabusHighlights: string[];
  isPaid: boolean;
  schedule?: string;
  razorpayKeyId?: string;
  whatsappRedirectUrl?: string;
  privatePlaylistUrl?: string;
}

export type MaterialCategory = string;

export interface StudyMaterial {
  id: string;
  title: string;
  category: MaterialCategory;
  targetClass: string;
  subject: string;
  chapter: string;
  pages: number;
  downloadUrl: string;
  isPremium: boolean;
  fileType: 'pdf' | 'doc' | 'zip';
  dateAdded: string;
  downloadsCount: number;
  previewContent?: string;
  googleDriveUrl?: string;
  isGoogleDrive?: boolean;
  uploadedBy?: string;
  uploadedById?: string;
}

export type LiveStreamType = 'youtube' | 'webrtc' | 'meet' | 'direct_url' | 'pdf_only';

export interface LivePdfAnnotationPoint {
  x: number;
  y: number;
}

export interface LivePdfAnnotationStroke {
  id: string;
  page: number;
  color: string;
  width: number;
  isHighlighter?: boolean;
  points: LivePdfAnnotationPoint[];
}

export interface LivePdfLaserPointer {
  x: number;
  y: number;
  page: number;
  active: boolean;
  updatedAt: number;
}

export interface LivePdfConfig {
  hasPdf: boolean;
  materialId?: string;
  title?: string;
  pdfUrl?: string;
  totalPages: number;
  currentPage: number;
  allowDownload?: boolean;
  publishedToVault?: boolean;
  annotations?: LivePdfAnnotationStroke[];
  laserPointer?: LivePdfLaserPointer | null;
  updatedAt?: number;
}

export interface LiveClassChatMessage {
  id: string;
  senderName: string;
  senderRole: 'teacher' | 'staff' | 'admin' | 'student';
  text: string;
  timestamp: string;
}

export interface LiveClassSession {
  id: string;
  title: string;
  subject: string;
  targetClass: string;
  branch?: string;
  teacherId: string;
  teacherName: string;
  status: 'live' | 'scheduled' | 'ended';
  streamType: LiveStreamType;
  streamUrl?: string;
  pinnedNote?: string;
  scheduledAt?: string;
  startedAt?: string;
  endedAt?: string;
  livePdf: LivePdfConfig;
  chatMessages?: LiveClassChatMessage[];
  createdAt?: string;
}

export interface SyllabusChapter {
  name: string;
  subtopics: string[];
  weightage: string;
  estimatedHours: number;
}

export interface SyllabusItem {
  id: string;
  targetClass: string;
  subject: string;
  examBoard: string;
  chapters: SyllabusChapter[];
  pdfUrl: string;
  totalMarks: number;
  academicYear: string;
}

export interface Notice {
  id: string;
  title: string;
  category: 'admission' | 'exam' | 'batch' | 'holiday' | 'event' | 'general' | 'ptm';
  date: string;
  isImportant: boolean;
  badgeText?: string;
  description: string;
}

export type VideoPlatform = 'youtube' | 'instagram' | 'facebook' | 'twitter' | 'other';

export interface VideoLecture {
  id: string;
  title: string;
  youtubeUrl: string;
  videoUrl?: string;
  platform?: VideoPlatform;
  videoId?: string;
  youtubeId?: string;
  thumbnail?: string;
  duration: string;
  views: string;
  subject: string;
  targetClass: string;
  playlistName?: string;
  instructor: string;
  isPublished?: boolean;
  isFeatured?: boolean;
  notesPdfUrl?: string;
  dateAdded?: string;
}

export interface InstagramPost {
  id: string;
  postUrl: string;
  title?: string;
  caption?: string;
  likes: number | string;
  comments: number | string;
  date?: string;
  timestamp?: string;
  imageUrl: string;
  type?: 'reel' | 'post' | string;
}

export interface GalleryItem {
  id: string;
  title: string;
  description?: string;
  category: 'classroom' | 'computer_lab' | 'celebration' | 'awards' | 'toppers' | 'event' | 'students' | 'lab' | 'events' | string;
  imageUrl: string;
  date: string;
  allowDownload?: boolean;
}

export interface Student {
  id: string;
  name: string;
  email: string;
  phone: string;
  targetClass?: string;
  classEnrolled?: string;
  enrolledClass?: string;
  selectedSubjects?: string[];
  avatar?: string;
  avatarUrl?: string;
  enrolledCourses: string[];
  completedLessons?: string[];
  courseProgress: { [courseId: string]: number };
  quizScores?: { [testId: string]: number };
  dateJoined?: string;
  joinedDate?: string;
  role?: 'student' | 'admin' | 'staff' | 'teacher';
  branch?: string;
  designation?: string;
  isActive?: boolean;
  mustChangePassword?: boolean;
  tempPassword?: string;
}

export interface Transaction {
  id: string;
  studentName: string;
  studentEmail: string;
  studentPhone: string;
  courseId: string;
  courseName: string;
  amount: number;
  paymentMethod: string;
  date: string;
  status: 'Completed' | 'Pending' | 'Failed' | 'Pending Verification' | 'Rejected';
  utrNumber: string;
  evidenceImage?: string;
  isVerified?: boolean;
}

export interface MockQuestion {
  id: number;
  question: string;
  options: string[];
  correctOption: number;
  explanation: string;
}

export interface MockTest {
  id: string;
  title: string;
  targetClass: string;
  subject: string;
  durationMinutes: number;
  totalMarks: number;
  passingMarks: number;
  questions: MockQuestion[];
}

export interface AdmissionInquiry {
  id: string;
  studentName: string;
  parentName: string;
  phone: string;
  email: string;
  currentClass: string;
  targetCourse: string;
  message: string;
  date: string;
  status: 'New' | 'Contacted' | 'Enrolled';
}

// Advertisement Types
export type AdPlacement = 'hero_top' | 'between_sections' | 'study_vault' | 'mobile_in_feed';

export interface Advertisement {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  destinationUrl: string;
  placement: AdPlacement;
  badge?: string;
  isActive: boolean;
  priority: number;
  startDate?: string;
  endDate?: string;
  clicks?: number;
  createdAt?: string;
}

// Review Types
export interface Review {
  id: string;
  studentName: string;
  studentClass: string;
  rating: number;
  comment: string;
  status: 'pending' | 'approved' | 'rejected';
  date: string;
}

// Social Media Link
export interface SocialLink {
  id: string;
  platform: 'youtube' | 'instagram' | 'whatsapp' | 'facebook';
  label: string;
  url: string;
  isEnabled: boolean;
}

export interface VisualOverrideItem {
  selector: string;
  type: 'text' | 'image' | 'element';
  originalValue?: string;
  value?: string;
  backgroundColor?: string;
  backgroundImage?: string;
  textColor?: string;
  linkUrl?: string;
}

// Website Global Settings
export interface WebsiteSettings {
  instituteName: string;
  shortName?: string;
  instituteTagline?: string;
  logoUrl?: string;
  faviconUrl?: string;
  directorName: string;
  contactPhone: string;
  contactEmail: string;
  contactAddress: string;
  googleMapsEmbedUrl?: string;
  emergencyAlertText: string;
  noticeTickerSpeed: 'slow' | 'normal' | 'fast';
  heroBadgeText: string;
  allowStudentReviews: boolean;
  maintenanceMode: boolean;
  razorpayKeyId?: string;
  defaultWhatsappRedirectUrl?: string;
  defaultPlaylistRedirectUrl?: string;
  heroPosterUrl?: string;
  directorPhotoUrl?: string;
  directorMessage?: string;
  instituteSubtagline?: string;
  ratingBadgeTop?: string;
  ratingBadgeGrade?: string;
  ratingBadgeSub?: string;
  officeHours?: string;
  phone?: string;
  visualOverrides?: Record<string, VisualOverrideItem>;
  sectionOrder?: string[];
  heroColumnsOrder?: string[];
  headerOrder?: string[];
  enableScreenshotProtection?: boolean;
}

// Staff & Branch Admission Management Types
export interface StaffMember {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: 'staff' | 'teacher';
  branch: string;
  designation: string;
  isActive?: boolean;
  createdAt?: string;
}

export interface StaffAttendance {
  id: string;
  staffId: string;
  staffName: string;
  staffEmail?: string;
  branch: string;
  date: string;
  status: 'Present' | 'Absent' | 'On Leave';
  reason?: string;
  substituteStaffId?: string;
  substituteStaffName?: string;
  checkInTime?: string;
  createdAt?: string;
}

export interface StaffLeave {
  id: string;
  staffId: string;
  staffName: string;
  staffEmail?: string;
  branch: string;
  startDate: string;
  endDate: string;
  leaveType: 'Absent' | 'On Leave' | 'Emergency Off';
  reason: string;
  substituteStaffId?: string;
  substituteStaffName?: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  adminNote?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt?: string;
}

export interface Holiday {
  id: string;
  date: string;
  endDate?: string;
  title: string;
  type: 'Holiday' | 'Half Day' | 'Exam Off';
  branch: string;
  createdBy?: string;
  createdAt?: string;
}

export interface BranchAdmission {
  id: string;
  studentName: string;
  parentName?: string;
  phone: string;
  email?: string;
  targetClass: string;
  courseName?: string;
  branch: string;
  assignedTeacherId: string;
  assignedTeacherName: string;
  admissionType: 'Enrolled' | 'Visited'; // Admitted vs Campus Visit inquiry
  feesPaid?: number;
  notes?: string;
  date: string;
  status?: string;
  createdAt?: string;
}

export interface StaffDashboardStats {
  branches: string[];
  summary: {
    totalStaff: number;
    totalEnrolled: number;
    totalVisited: number;
    totalInteractions: number;
    staffPresent: number;
    staffAbsent: number;
    staffOnLeave: number;
    overallConversionRate: number;
  };
  branchStats: Array<{
    branch: string;
    totalStaff: number;
    staffPresent: number;
    staffAbsent: number;
    staffOnLeave: number;
    totalEnrolled: number;
    totalVisited: number;
    totalStudents: number;
    conversionRate: number;
  }>;
  teacherStats: Array<{
    id: string;
    name: string;
    email: string;
    phone?: string;
    branch: string;
    designation: string;
    totalEnrolled: number;
    totalVisited: number;
    totalStudents: number;
    todayStatus: 'Present' | 'Absent' | 'On Leave' | 'Not Marked';
    todayReason?: string;
    todayCheckIn?: string;
  }>;
  leaveReasons: Array<{
    staffName: string;
    branch: string;
    status: string;
    reason: string;
    checkInTime?: string;
  }>;
}

export interface TeacherTask {
  id: string;
  title: string;
  description?: string;
  assignedToStaffId: string;
  assignedToStaffName?: string;
  dueDate: string;
  priority?: 'High' | 'Normal' | 'Low';
  status: 'Pending' | 'Completed';
  reportNote?: string;
  submittedAt?: string;
  createdAt?: string;
}

export interface StudentDailyAttendance {
  id: string;
  studentId: string;
  studentName: string;
  teacherId: string;
  branch: string;
  date: string;
  status: 'Present' | 'Absent' | 'On Leave';
  reason?: string;
  recordedAt?: string;
}

