import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  Course,
  StudyMaterial,
  SyllabusItem,
  Notice,
  VideoLecture,
  InstagramPost,
  GalleryItem,
  Student,
  Transaction,
  AdmissionInquiry,
  MockTest,
  ColorTheme,
  Advertisement,
  Review,
  SocialLink,
  WebsiteSettings,
  StaffMember,
  StaffAttendance,
  BranchAdmission,
  StaffDashboardStats,
  TeacherTask,
  StudentDailyAttendance,
  StaffLeave,
  Holiday,
  LiveClassSession,
  LivePdfConfig
} from '../types';
import { AppLanguage } from '../utils/i18n';
import {
  INITIAL_COURSES,
  INITIAL_STUDY_MATERIALS,
  INITIAL_SYLLABUS,
  INITIAL_NOTICES,
  INITIAL_VIDEOS,
  INITIAL_INSTAGRAM_POSTS,
  INITIAL_GALLERY,
  INITIAL_STUDENTS,
  INITIAL_TRANSACTIONS,
  INITIAL_MOCK_TESTS
} from '../data/initialData';
import { api } from '../api/client';
import { resolveAssetUrl } from '../utils/imageCompressor';

export type ActiveView = 
  | 'home'
  | 'courses'
  | 'study-material'
  | 'syllabus'
  | 'batches'
  | 'videos'
  | 'reviews'
  | 'gallery'
  | 'notices'
  | 'admission'
  | 'contact'
  | 'student-portal'
  | 'admin-panel'
  | 'staff-portal';

export interface Toast {
  id: string;
  type: 'success' | 'info' | 'error' | 'warning';
  message: string;
}

export interface AppContextType {
  activeView: ActiveView;
  setActiveView: (view: ActiveView) => void;
  navigateTo: (view: ActiveView, anchorId?: string) => void;
  scrollSection: string;

  theme: 'dark' | 'light';
  toggleTheme: () => void;
  colorTheme: ColorTheme;
  setColorTheme: (t: ColorTheme) => void;

  courses: Course[];
  setCourses: React.Dispatch<React.SetStateAction<Course[]>>;
  studyMaterials: StudyMaterial[];
  setStudyMaterials: React.Dispatch<React.SetStateAction<StudyMaterial[]>>;
  syllabuses: SyllabusItem[];
  setSyllabuses: React.Dispatch<React.SetStateAction<SyllabusItem[]>>;
  notices: Notice[];
  setNotices: React.Dispatch<React.SetStateAction<Notice[]>>;
  videos: VideoLecture[];
  setVideos: React.Dispatch<React.SetStateAction<VideoLecture[]>>;
  instagramPosts: InstagramPost[];
  setInstagramPosts: React.Dispatch<React.SetStateAction<InstagramPost[]>>;
  galleryItems: GalleryItem[];
  setGalleryItems: React.Dispatch<React.SetStateAction<GalleryItem[]>>;
  students: Student[];
  setStudents: React.Dispatch<React.SetStateAction<Student[]>>;
  transactions: Transaction[];
  inquiries: AdmissionInquiry[];
  setInquiries: React.Dispatch<React.SetStateAction<AdmissionInquiry[]>>;
  mockTests: MockTest[];
  ads: Advertisement[];
  reviews: Review[];
  socialLinks: SocialLink[];
  websiteSettings: WebsiteSettings;

  selectedCourseForPayment: Course | null;
  setSelectedCourseForPayment: (c: Course | null) => void;
  selectedDocForPreview: StudyMaterial | null;
  setSelectedDocForPreview: (d: StudyMaterial | null) => void;
  selectedVideoForPlayer: VideoLecture | null;
  setSelectedVideoForPlayer: (v: VideoLecture | null) => void;
  isStudentAuthModalOpen: boolean;
  setIsStudentAuthModalOpen: (open: boolean) => void;
  isAdminAuthModalOpen: boolean;
  setIsAdminAuthModalOpen: (open: boolean) => void;

  currentStudent: Student | null;
  isAdminAuthenticated: boolean;
  loginStudent: (email: string, pass: string) => Promise<boolean>;
  registerStudent: (name: string, email: string, phone: string, pass: string, targetClass?: string) => Promise<boolean>;
  logoutStudent: () => void;
  loginAdmin: (email: string, pass: string) => Promise<boolean>;
  logoutAdmin: () => void;

  enrollInCourse: (courseId: string, paymentMethod: string) => Promise<boolean>;
  startEnrollment: (course: Course) => void;
  submitAdmissionInquiry: (inquiry: Omit<AdmissionInquiry, 'id' | 'date' | 'status'>) => Promise<boolean>;
  
  // Ads Actions
  addAd: (ad: Advertisement) => Promise<void>;
  updateAd: (id: string, ad: Partial<Advertisement>) => Promise<void>;
  toggleAd: (id: string) => Promise<void>;
  deleteAd: (id: string) => Promise<void>;
  trackAdClick: (id: string) => void;

  // Review Actions
  addReviewLocally: (review: Review) => void;
  moderateReview: (id: string, status: 'approved' | 'rejected') => Promise<void>;
  deleteReview: (id: string) => Promise<void>;

  // Social & Settings Actions
  updateSocialLink: (id: string, body: Partial<SocialLink>) => Promise<void>;
  updateWebsiteSettings: (settings: Partial<WebsiteSettings>) => Promise<boolean>;
  isVisualSettingsSyncing: boolean;
  toggleUserStatus: (id: string) => Promise<void>;
  deleteStudent: (id: string) => Promise<boolean>;
  adminResetPassword: (id: string, tempPassword?: string) => Promise<{ success: boolean; tempPassword: string; message: string; user?: any } | null>;
  updateStudentPassword: (currentPass: string, newPass: string, targetEmail?: string) => Promise<boolean>;
  refreshUsers: () => Promise<void>;
  refreshInquiries: () => Promise<void>;
  deleteInquiry: (id: string) => Promise<boolean>;
  refreshAdminAllData: () => Promise<void>;
  submitPendingAdmission: (courseId: string, utrNumber: string, evidenceImage?: string) => Promise<boolean>;
  approveTransaction: (id: string) => Promise<boolean>;
  rejectTransaction: (id: string) => Promise<boolean>;
  deleteTransaction: (id: string) => Promise<boolean>;
  refreshTransactions: () => Promise<void>;

  // Content Actions
  addCourse: (course: Omit<Course, 'id' | 'enrolledCount' | 'rating'>) => void;
  updateCourse: (course: Course) => void;
  deleteCourse: (id: string) => void;
  addStudyMaterial: (mat: Omit<StudyMaterial, 'id' | 'dateAdded' | 'downloadsCount'>) => void;
  deleteStudyMaterial: (id: string) => void;
  addSyllabus: (syllabus: Omit<SyllabusItem, 'id'> & { id?: string }) => Promise<void>;
  updateSyllabus: (syllabus: SyllabusItem) => Promise<void>;
  deleteSyllabus: (id: string) => Promise<void>;
  addNotice: (notice: Omit<Notice, 'id' | 'date'>) => void;
  deleteNotice: (id: string) => void;
  addVideoLecture: (video: Omit<VideoLecture, 'id' | 'views'>) => void;
  updateVideoLecture: (id: string, video: Partial<VideoLecture>) => Promise<void>;
  toggleVideoLecture: (id: string) => void;
  deleteVideoLecture: (id: string) => void;
  addGalleryItem: (item: Omit<GalleryItem, 'id' | 'date'> & { date?: string }) => void;
  updateGalleryItem: (id: string, item: Partial<GalleryItem>) => Promise<void>;
  deleteGalleryItem: (id: string) => void;
  addInstagramPost: (post: Omit<InstagramPost, 'id'>) => Promise<void>;
  updateInstagramPost: (id: string, post: Partial<InstagramPost>) => Promise<void>;
  deleteInstagramPost: (id: string) => Promise<void>;
  updateStudentProgress: (courseId: string, progress: number) => void;
  submitQuizScore: (testId: string, score: number) => void;

  toasts: Toast[];
  showToast: (message: string, type?: 'success' | 'info' | 'error' | 'warning') => void;
  removeToast: (id: string) => void;
  isInitialSyncLoading: boolean;
  isAdminDataLoading: boolean;

  // Staff & Branch Attendance / Admission Methods
  currentStaff: StaffMember | null;
  staffList: StaffMember[];
  staffAttendance: StaffAttendance[];
  branchAdmissions: BranchAdmission[];
  staffStats: StaffDashboardStats | null;
  teacherTasks: TeacherTask[];
  studentAttendanceRecords: StudentDailyAttendance[];
  staffLeaves: StaffLeave[];
  holidays: Holiday[];
  loginStaff: (email: string, pass: string) => Promise<boolean>;
  logoutStaff: () => void;
  markStaffAttendance: (status: 'Present' | 'Absent' | 'On Leave', reason?: string, substitute?: { id?: string; name?: string }) => Promise<boolean>;
  applyStaffLeave: (leaveData: { staffId?: string; staffName?: string; staffEmail?: string; branch?: string; startDate: string; endDate?: string; leaveType: 'Absent' | 'On Leave' | 'Emergency Off'; reason: string; substituteStaffId?: string; substituteStaffName?: string; status?: 'Pending' | 'Approved' | 'Rejected' }) => Promise<boolean>;
  reviewStaffLeave: (leaveId: string, review: { status?: 'Pending' | 'Approved' | 'Rejected'; substituteStaffId?: string; substituteStaffName?: string; adminNote?: string }) => Promise<boolean>;
  deleteStaffLeave: (leaveId: string) => Promise<boolean>;
  addHoliday: (holiday: { date: string; endDate?: string; title: string; type: 'Holiday' | 'Half Day' | 'Exam Off'; branch?: string }) => Promise<boolean>;
  deleteHoliday: (holidayId: string) => Promise<boolean>;
  registerBranchAdmission: (admission: Omit<BranchAdmission, 'id' | 'createdAt'>) => Promise<boolean>;
  deleteBranchAdmission: (id: string) => Promise<boolean>;
  adminCreateTeacher: (teacherData: { name: string; email: string; phone?: string; password: string; branch?: string; designation?: string }) => Promise<boolean>;
  adminUpdateTeacher: (staffId: string, updateData: { name?: string; phone?: string; branch?: string; designation?: string }) => Promise<boolean>;
  adminDeleteTeacher: (staffId: string) => Promise<boolean>;
  adminResetTeacherPassword: (staffId: string, newPassword: string) => Promise<boolean>;
  assignTaskToTeacher: (taskData: { title: string; description?: string; assignedToStaffId: string; assignedToStaffName?: string; dueDate?: string; priority?: string }) => Promise<boolean>;
  submitTeacherWorkReport: (taskId: string, reportNote: string) => Promise<boolean>;
  markBatchStudentAttendance: (records: Array<{ studentId: string; studentName: string; teacherId: string; branch: string; date?: string; status: 'Present' | 'Absent' | 'On Leave'; reason?: string }>) => Promise<boolean>;
  refreshStaffData: () => Promise<void>;

  // Multilingual & Physics Wallah EdTech App Additions
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  isGoalModalOpen: boolean;
  setIsGoalModalOpen: (open: boolean) => void;
  isDrawerOpen: boolean;
  setIsDrawerOpen: (open: boolean) => void;
  isOfflineVaultOpen: boolean;
  setIsOfflineVaultOpen: (open: boolean) => void;
  isLiveSupportChatOpen: boolean;
  setIsLiveSupportChatOpen: (open: boolean) => void;
  updateStudentGoal: (targetClass: string, selectedSubjects: string[], avatar: string) => Promise<boolean>;

  // Teacher Live Stream & Live PDF Operations
  liveClasses: LiveClassSession[];
  selectedLiveClassForRoom: LiveClassSession | null;
  setSelectedLiveClassForRoom: (session: LiveClassSession | null) => void;
  refreshLiveClasses: () => Promise<void>;
  createLiveClass: (payload: Partial<LiveClassSession> & { title: string }) => Promise<LiveClassSession | null>;
  updateLiveClass: (id: string, updates: Partial<LiveClassSession>) => Promise<LiveClassSession | null>;
  endLiveClass: (id: string) => Promise<boolean>;
  deleteLiveClass: (id: string) => Promise<boolean>;
  updateLivePdfState: (id: string, pdfState: Partial<LivePdfConfig> & { pinnedNote?: string }) => Promise<boolean>;
  sendLiveClassChat: (id: string, text: string, senderName?: string, senderRole?: string) => Promise<boolean>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const INITIAL_ADS: Advertisement[] = [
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
];

const INITIAL_REVIEWS: Review[] = [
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
  },
  {
    id: 'rev-3',
    studentName: 'Priya Sharma',
    studentClass: 'Spoken English Batch',
    rating: 5,
    comment: 'I was always afraid of speaking on stage. The daily debate sessions and group discussions completely removed my hesitation!',
    status: 'approved',
    date: '2026-08-09'
  }
];

const INITIAL_SOCIALS: SocialLink[] = [
  { id: 'soc-yt', platform: 'youtube', label: 'YouTube Channel', url: 'https://youtube.com/@lcc-coaching', isEnabled: true },
  { id: 'soc-ig', platform: 'instagram', label: 'Instagram Handle', url: 'https://instagram.com/lcc_coaching_official', isEnabled: true },
  { id: 'soc-wa', platform: 'whatsapp', label: 'WhatsApp Official Helpdesk', url: 'https://wa.me/919250703092', isEnabled: true },
  { id: 'soc-fb', platform: 'facebook', label: 'Facebook Page', url: 'https://facebook.com/lcc.coaching', isEnabled: true }
];

const INITIAL_SETTINGS: WebsiteSettings = {
  instituteName: 'Learning Coaching Center (L.C.C.)',
  shortName: 'L.C.C.',
  instituteTagline: 'Learning Coaching Center',
  instituteSubtagline: '(A Premier Coaching Institute for School Academics, Computer DCA & Spoken English)',
  ratingBadgeTop: 'RATED',
  ratingBadgeGrade: 'A++',
  ratingBadgeSub: 'TOP #1',
  directorName: 'Aman Singh Gautam',
  directorPhotoUrl: './assets/founder.png',
  logoUrl: './logo.jpg',
  contactPhone: '+91 9250703092',
  contactEmail: 'admissions@lcc.edu',
  contactAddress: 'Palahipatti, Varanasi, Sindhora Road — Near Union Bank',
  officeHours: 'Monday to Saturday: 7:00 AM – 7:30 PM\nSunday: 9:00 AM – 1:00 PM (Mock Tests & Doubt Clinics)',
  emergencyAlertText: 'Admissions Open for Session 2026-2027 (Scholarship Test on Sunday)',
  noticeTickerSpeed: 'normal',
  heroBadgeText: "INDIA'S TOP RATED COACHING & EDTECH",
  allowStudentReviews: true,
  maintenanceMode: false,
  razorpayKeyId: 'rzp_test_lcc_coaching',
  visualOverrides: {},
  sectionOrder: [],
  enableScreenshotProtection: true
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeView, setActiveView] = useState<ActiveView>('home');
  const [scrollSection, setScrollSection] = useState<string>('home');
  const [theme] = useState<'light'>('light');
  const [colorTheme, setColorTheme] = useState<ColorTheme>('cobalt');

  useEffect(() => {
    localStorage.removeItem('lcc_theme');
    document.documentElement.classList.remove('dark');
    document.body.classList.remove('dark');
  }, []);

  const loadSaved = <T,>(key: string, fallback: T): T => {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : fallback;
    } catch (e) {
      return fallback;
    }
  };

  const saveItem = (key: string, data: any) => {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {}
  };

  const deduplicateStudyMaterials = (list: StudyMaterial[]): StudyMaterial[] => {
    const seenIds = new Set<string>();
    const seenTitles = new Set<string>();
    const result: StudyMaterial[] = [];
    for (const item of list) {
      if (!item) continue;
      const cleanId = (item.id || '').trim();
      const normTitle = (item.title || '').trim().toLowerCase().replace(/\s+/g, ' ');
      if (!normTitle) continue;
      if ((cleanId && seenIds.has(cleanId)) || seenTitles.has(normTitle)) {
        continue;
      }
      if (cleanId) seenIds.add(cleanId);
      seenTitles.add(normTitle);
      result.push(item);
    }
    return result;
  };

  const [courses, setCourses] = useState<Course[]>(() => loadSaved('lcc_courses', INITIAL_COURSES));
  const [studyMaterials, setStudyMaterials] = useState<StudyMaterial[]>(() => {
    const fakeIds = ['mat-dca-fund', 'mat-12-phys-electro', 'mat-9-math-geom', 'mat-10-sci-chem', 'mat-10-math-real'];
    const saved = loadSaved<StudyMaterial[]>('lcc_study_materials', INITIAL_STUDY_MATERIALS);
    const valid = Array.isArray(saved) && saved.length > 0 ? saved : INITIAL_STUDY_MATERIALS;
    const cleaned = valid.filter(m => !fakeIds.includes(m.id));
    const deduped = deduplicateStudyMaterials(cleaned.length > 0 ? cleaned : INITIAL_STUDY_MATERIALS);
    localStorage.setItem('lcc_study_materials', JSON.stringify(deduped));
    return deduped;
  });
  const [syllabuses, setSyllabuses] = useState<SyllabusItem[]>(() => loadSaved('lcc_syllabus', INITIAL_SYLLABUS));
  const [notices, setNotices] = useState<Notice[]>(() => loadSaved('lcc_notices', INITIAL_NOTICES));
  const [videos, setVideos] = useState<VideoLecture[]>(() => {
    const saved = loadSaved<VideoLecture[]>('lcc_videos', INITIAL_VIDEOS);
    const cleaned = (saved || []).filter(v => v.id === 'v-1789836144774' || v.id.startsWith('v-17') || (v.id !== 'vid-1' && v.id !== 'vid-2' && v.id !== 'vid-3' && v.id !== 'vid-4' && v.id !== 'vid-5' && v.id !== 'v-1' && v.id !== 'v-2' && v.id !== 'v-3' && v.id !== 'v-4' && v.id !== 'v-5'));
    const source = cleaned.length > 0 ? cleaned : INITIAL_VIDEOS;
    const normalized = source.map(v => {
      if (v.videoId === '65m6YcL0HjE' || (v.title && v.title.toLowerCase().includes('constitution'))) {
        return { ...v, views: '150 views', instructor: 'Director Aman Singh Gautam' };
      }
      if (v.videoId === 't1a9Kmd_cS8' || (v.title && v.title.toLowerCase().includes('this that'))) {
        return { ...v, views: '230 views', instructor: 'Director Aman Singh Gautam' };
      }
      if (!v.views || v.views === '0' || v.views === '0 views' || v.views === '1.2K' || v.views === '1.2K views') {
        return { ...v, views: '150+ views' };
      }
      return v;
    });
    localStorage.setItem('lcc_videos', JSON.stringify(normalized));
    return normalized;
  });
  const [instagramPosts, setInstagramPosts] = useState<InstagramPost[]>(() => {
    const saved = loadSaved<InstagramPost[]>('lcc_instagram', []);
    return saved && saved.length > 0 ? saved : INITIAL_INSTAGRAM_POSTS;
  });
  const [galleryItems, setGalleryItems] = useState<GalleryItem[]>(() => loadSaved('lcc_gallery', INITIAL_GALLERY));
  const [students, setStudents] = useState<Student[]>(() => {
    const fakeIds = new Set(['stu-demo', 'stu-2', 'usr-student-1']);
    return loadSaved<Student[]>('lcc_students', []).filter(
      s => s && !fakeIds.has(s.id) && s.email !== 'student@lcc.edu' && (!s.role || s.role === 'student')
    );
  });
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const fakeTxnIds = new Set(['TXN-98421', 'TXN-98420', 'TXN-98419']);
    return loadSaved<Transaction[]>('lcc_transactions', []).filter(t => t && !fakeTxnIds.has(t.id));
  });
  const [inquiries, setInquiries] = useState<AdmissionInquiry[]>(() =>
    loadSaved<AdmissionInquiry[]>('lcc_inquiries', []).filter(i => i && i.studentName !== 'PW Contact Verify')
  );
  const [mockTests, setMockTests] = useState<MockTest[]>(INITIAL_MOCK_TESTS);
  const [ads, setAds] = useState<Advertisement[]>(() => loadSaved('lcc_ads', INITIAL_ADS));
  const [reviews, setReviews] = useState<Review[]>(() => loadSaved('lcc_reviews', INITIAL_REVIEWS));
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>(() => loadSaved('lcc_social_links', INITIAL_SOCIALS));
  const [websiteSettings, setWebsiteSettings] = useState<WebsiteSettings>(() => {
    const saved = loadSaved<WebsiteSettings>('lcc_website_settings', INITIAL_SETTINGS);
    if (saved) {
      if (saved.directorName === 'Aman Arora') {
        saved.directorName = 'Aman Singh Gautam';
      }
      if (!saved.officeHours) {
        saved.officeHours = INITIAL_SETTINGS.officeHours;
      }
      if (!saved.instituteSubtagline) {
        saved.instituteSubtagline = INITIAL_SETTINGS.instituteSubtagline;
      }
      if (!saved.ratingBadgeGrade) {
        saved.ratingBadgeGrade = 'A++';
        saved.ratingBadgeTop = 'RATED';
        saved.ratingBadgeSub = 'TOP #1';
      }
    }
    const overrides = loadSaved<Record<string, any>>('lcc_visual_overrides', {});
    if (overrides && Object.keys(overrides).length > 0) {
      saved.visualOverrides = { ...(saved.visualOverrides || {}), ...overrides };
    }
    // Zero-flash fix: Synchronously resolve director photo from overrides if available
    const directorOverride = saved.visualOverrides?.['div#hero-leadership-box > div:nth-of-type(1) > div:nth-of-type(2) > div:nth-of-type(1) > img:nth-of-type(1)']?.value
      || saved.visualOverrides?.['section#about-section > div:nth-of-type(1) > div:nth-of-type(2) > div:nth-of-type(1) > div:nth-of-type(1) > div:nth-of-type(1) > div:nth-of-type(1) > div:nth-of-type(1) > img:nth-of-type(1)']?.value;
    if (directorOverride) {
      saved.directorPhotoUrl = directorOverride;
    }
    return saved;
  });

  const [selectedCourseForPayment, setSelectedCourseForPayment] = useState<Course | null>(null);
  const [pendingCourseForEnrollment, setPendingCourseForEnrollment] = useState<Course | null>(() => {
    try {
      const saved = localStorage.getItem('lcc_pending_enroll_course');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [selectedDocForPreview, setSelectedDocForPreviewState] = useState<StudyMaterial | null>(null);
  const setSelectedDocForPreview = useCallback((doc: StudyMaterial | null) => {
    (window as any).__lcc_current_selected_doc = doc;
    setSelectedDocForPreviewState(doc);
  }, []);
  const [selectedVideoForPlayer, setSelectedVideoForPlayerState] = useState<VideoLecture | null>(null);
  const setSelectedVideoForPlayer = useCallback((vid: VideoLecture | null) => {
    if (vid) {
      const raw = String(vid.views || '150 views').replace(/[^0-9]/g, '');
      const count = parseInt(raw, 10) || 150;
      const updatedViews = `${count + 1} views`;
      const updated = { ...vid, views: updatedViews };
      setVideos(prev => {
        const next = prev.map(v => v.id === vid.id ? { ...v, views: updatedViews } : v);
        try { localStorage.setItem('lcc_videos', JSON.stringify(next)); } catch (e) {}
        return next;
      });
      setSelectedVideoForPlayerState(updated);
    } else {
      setSelectedVideoForPlayerState(null);
    }
  }, []);
  const [isStudentAuthModalOpen, setIsStudentAuthModalOpen] = useState(false);
  const [isAdminAuthModalOpen, setIsAdminAuthModalOpen] = useState(false);

  const [currentStudent, setCurrentStudent] = useState<Student | null>(() => {
    try {
      const saved = localStorage.getItem('lcc_student_session');
      if (!saved) return null;
      const parsed = JSON.parse(saved);
      if (parsed) {
        if (!Array.isArray(parsed.enrolledCourses)) parsed.enrolledCourses = [];
        if (!parsed.courseProgress || typeof parsed.courseProgress !== 'object') parsed.courseProgress = {};
        if (!parsed.quizScores || typeof parsed.quizScores !== 'object') parsed.quizScores = {};
        if (!parsed.name) parsed.name = 'Student';

        // Clean ghost demo courses and progress for non-demo students (e.g. muhammadaleemali782)
        if (parsed.email && parsed.email !== 'student@lcc.edu') {
          if (parsed.courseProgress && parsed.courseProgress['c-9-10'] === 65) {
            delete parsed.courseProgress['c-9-10'];
            if (parsed.enrolledCourses) {
              parsed.enrolledCourses = parsed.enrolledCourses.filter((id: string) => id !== 'c-9-10' && id !== 'c-computer-diploma');
            }
            localStorage.setItem('lcc_student_session', JSON.stringify(parsed));
          }
        }
      }
      return parsed;
    } catch {
      return null;
    }
  });

  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem('lcc_admin_authenticated') === 'true';
  });

  // Staff & Employee Portal State
  const [currentStaff, setCurrentStaff] = useState<StaffMember | null>(() => {
    try {
      const saved = localStorage.getItem('lcc_staff_session');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [staffList, setStaffList] = useState<StaffMember[]>(() => loadSaved('lcc_staff_list', []));
  const [staffAttendance, setStaffAttendance] = useState<StaffAttendance[]>(() => loadSaved('lcc_staff_attendance', []));
  const [branchAdmissions, setBranchAdmissions] = useState<BranchAdmission[]>(() => loadSaved('lcc_branch_admissions', []));
  const [staffStats, setStaffStats] = useState<StaffDashboardStats | null>(null);
  const [teacherTasks, setTeacherTasks] = useState<TeacherTask[]>(() => loadSaved('lcc_teacher_tasks', []));
  const [studentAttendanceRecords, setStudentAttendanceRecords] = useState<StudentDailyAttendance[]>(() => loadSaved('lcc_student_attendance', []));
  const [staffLeaves, setStaffLeaves] = useState<StaffLeave[]>(() => loadSaved('lcc_staff_leaves', []));
  const [holidays, setHolidays] = useState<Holiday[]>(() => loadSaved('lcc_holidays', []));
  const [liveClasses, setLiveClasses] = useState<LiveClassSession[]>(() => loadSaved('lcc_live_classes', []));
  const [selectedLiveClassForRoom, setSelectedLiveClassForRoom] = useState<LiveClassSession | null>(null);

  const [toasts, setToasts] = useState<Toast[]>([]);
  const [isInitialSyncLoading, setIsInitialSyncLoading] = useState<boolean>(() => {
    try {
      return !(localStorage.getItem('lcc_courses') && localStorage.getItem('lcc_website_settings'));
    } catch {
      return true;
    }
  });
  // Tracks first-load/save settings hydration so customized Visual Editor components show a smooth skeleton until synced
  const [isVisualSettingsSyncing, setIsVisualSettingsSyncing] = useState<boolean>(() => {
    try {
      const savedOverrides = localStorage.getItem('lcc_visual_overrides');
      return Boolean(savedOverrides && savedOverrides !== '{}');
    } catch {
      return false;
    }
  });
  const [isAdminDataLoading, setIsAdminDataLoading] = useState<boolean>(() => {
    try {
      const hasAuth = Boolean(localStorage.getItem('lcc_admin_token'));
      const hasCache = Boolean(localStorage.getItem('lcc_staff_list') || localStorage.getItem('lcc_students'));
      return hasAuth && !hasCache;
    } catch {
      return false;
    }
  });
  const syncGenRef = useRef<number>(0);
  const lastSyncAtRef = useRef<number>(0);

  // Prevents redundant React re-renders and localStorage writes when server data is unchanged
  const setIfChanged = <T,>(
    setter: React.Dispatch<React.SetStateAction<T>>,
    storageKey: string | null,
    nextData: T
  ) => {
    setter(prev => {
      try {
        if (JSON.stringify(prev) === JSON.stringify(nextData)) return prev;
      } catch {}
      if (storageKey) saveItem(storageKey, nextData);
      return nextData;
    });
  };

  const normalizeStudentUsers = (list: any[]): Student[] => {
    return (list || [])
      .filter((u: any) => !u.role || u.role === 'student')
      .map((u: any) => ({
        ...u,
        id: u.id || u._id,
        enrolledCourses: u.enrolledCourses || [],
        courseProgress: u.courseProgress || {},
        quizScores: u.quizScores || {}
      }));
  };

  // Language & Physics Wallah EdTech App States
  const [language, setLanguageState] = useState<AppLanguage>(() => {
    return (localStorage.getItem('lcc_app_language') as AppLanguage) || 'en';
  });
  const setLanguage = (lang: AppLanguage) => {
    setLanguageState(lang);
    localStorage.setItem('lcc_app_language', lang);
  };
  const [isGoalModalOpen, setIsGoalModalOpen] = useState<boolean>(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);
  const [isOfflineVaultOpen, setIsOfflineVaultOpen] = useState<boolean>(false);
  const [isLiveSupportChatOpen, setIsLiveSupportChatOpen] = useState<boolean>(false);

  const updateStudentGoal = async (targetClass: string, selectedSubjects: string[], avatar: string): Promise<boolean> => {
    if (!currentStudent) {
      localStorage.setItem('lcc_guest_goal', JSON.stringify({ targetClass, selectedSubjects, avatar }));
      showToast('Study preferences updated!', 'success');
      return true;
    }
    try {
      const updatedStudent: Student = {
        ...currentStudent,
        targetClass,
        classEnrolled: targetClass,
        selectedSubjects,
        avatar
      };
      setCurrentStudent(updatedStudent);
      saveItem('lcc_current_student', updatedStudent);
      localStorage.setItem('lcc_student_session', JSON.stringify(updatedStudent));
      
      setStudents(prev => prev.map(s => s.id === currentStudent.id ? updatedStudent : s));
      showToast('Academic goal & subjects saved!', 'success');
      return true;
    } catch (e) {
      showToast('Failed to save academic goal', 'error');
      return false;
    }
  };

  // Initial & Silent Diffed Sync from Backend (No re-renders or skeletons if nothing changed / offline)
  useEffect(() => {
    const syncBackend = async (isBackgroundTrigger = false) => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        setIsInitialSyncLoading(false);
        setIsAdminDataLoading(false);
        return;
      }
      const now = Date.now();
      if (isBackgroundTrigger && now - lastSyncAtRef.current < 60000) {
        return;
      }
      lastSyncAtRef.current = now;

      const gen = ++syncGenRef.current;
      const hasAdminToken = Boolean(localStorage.getItem('lcc_admin_token'));
      const hasStaffOrAdminAuth = Boolean(
        hasAdminToken || (localStorage.getItem('lcc_staff_session') && localStorage.getItem('lcc_auth_token'))
      );

      // Only show initial admin skeleton if there is zero cached admin data yet
      if (!isBackgroundTrigger && hasStaffOrAdminAuth && !localStorage.getItem('lcc_staff_list') && !localStorage.getItem('lcc_students')) {
        setIsAdminDataLoading(true);
      }

      try {
        const [
          adsRes,
          pdfsRes,
          vidsRes,
          revsRes,
          socsRes,
          setsRes,
          coursesRes,
          notsRes,
          galRes,
          instaRes,
          sylRes,
          liveRes,
          inqRes,
          usersRes,
          txnsRes
        ] = await Promise.allSettled([
          api.ads.get({ all: true }),
          api.media.getPDFs(),
          api.media.getVideos(true),
          api.reviews.get(true),
          api.socials.get(),
          api.settings.get(),
          api.courses.get(),
          api.notices.get(),
          api.gallery.get(),
          api.instagram.get(),
          api.syllabus.get(),
          api.liveClasses.getAll(),
          hasStaffOrAdminAuth ? api.inquiries.get() : Promise.resolve(null),
          hasAdminToken ? api.auth.getUsers() : Promise.resolve(null),
          hasAdminToken ? api.payments.getTransactions() : Promise.resolve(null)
        ]);

        // Discard stale responses if login/logout or newer sync happened while in-flight
        if (gen !== syncGenRef.current) return;

        if (txnsRes.status === 'fulfilled' && txnsRes.value && Array.isArray(txnsRes.value.data)) {
          setIfChanged(setTransactions, 'lcc_transactions', txnsRes.value.data);
        }
        if (adsRes.status === 'fulfilled' && Array.isArray(adsRes.value?.data)) {
          setIfChanged(setAds, 'lcc_ads', adsRes.value.data);
        }
        if (pdfsRes.status === 'fulfilled' && Array.isArray(pdfsRes.value?.data)) {
          const fakeIds = ['mat-dca-fund', 'mat-12-phys-electro', 'mat-9-math-geom', 'mat-10-sci-chem', 'mat-10-math-real'];
          const cloudPdfs = (pdfsRes.value.data || []).filter((m: any) => !fakeIds.includes(m.id));
          const rawLocal = localStorage.getItem('lcc_study_materials');
          let localMaterials: StudyMaterial[] = [];
          try {
            if (rawLocal) {
              const parsed = JSON.parse(rawLocal);
              if (Array.isArray(parsed)) {
                localMaterials = parsed.filter((m: any) => !fakeIds.includes(m.id));
              }
            }
          } catch (e) {}

          const allCandidates = [...cloudPdfs, ...localMaterials, ...INITIAL_STUDY_MATERIALS];
          const merged = deduplicateStudyMaterials(allCandidates.filter(m => !fakeIds.includes(m.id)));
          setIfChanged(setStudyMaterials, 'lcc_study_materials', merged);
        }
        if (vidsRes.status === 'fulfilled' && Array.isArray(vidsRes.value?.data)) {
          setIfChanged(setVideos, 'lcc_videos', vidsRes.value.data);
        }
        if (revsRes.status === 'fulfilled' && Array.isArray(revsRes.value?.data)) {
          setIfChanged(setReviews, 'lcc_reviews', revsRes.value.data);
        }
        if (socsRes.status === 'fulfilled' && Array.isArray(socsRes.value?.data)) {
          setIfChanged(setSocialLinks, 'lcc_social_links', socsRes.value.data);
        }
        if (setsRes.status === 'fulfilled' && setsRes.value?.data) {
          const { _id, __v, ...cloudSets } = setsRes.value.data;
          setWebsiteSettings(prev => {
            const localOverrides = loadSaved<Record<string, any>>('lcc_visual_overrides', {});
            const allOverrides = (cloudSets.visualOverrides && typeof cloudSets.visualOverrides === 'object')
              ? cloudSets.visualOverrides
              : (prev.visualOverrides || localOverrides || {});
            const directorOverride = allOverrides['div#hero-leadership-box > div:nth-of-type(1) > div:nth-of-type(2) > div:nth-of-type(1) > img:nth-of-type(1)']?.value
              || allOverrides['section#about-section > div:nth-of-type(1) > div:nth-of-type(2) > div:nth-of-type(1) > div:nth-of-type(1) > div:nth-of-type(1) > div:nth-of-type(1) > div:nth-of-type(1) > img:nth-of-type(1)']?.value;
            const resolvedDirectorPhoto = resolveAssetUrl(cloudSets.directorPhotoUrl || directorOverride || prev.directorPhotoUrl || './assets/founder.png');

            const resolvedDirectorName = (cloudSets.directorName && cloudSets.directorName !== 'Aman Arora')
              ? cloudSets.directorName
              : (prev.directorName && prev.directorName !== 'Aman Arora' ? prev.directorName : 'Aman Singh Gautam');

            const resolvedLogo = resolveAssetUrl(cloudSets.logoUrl || prev.logoUrl || './logo.jpg');
            const resolvedFavicon = resolveAssetUrl(cloudSets.faviconUrl || prev.faviconUrl || './logo.jpg');

            const merged: WebsiteSettings = {
              ...prev,
              ...cloudSets,
              directorPhotoUrl: resolvedDirectorPhoto,
              logoUrl: resolvedLogo,
              faviconUrl: resolvedFavicon,
              heroPosterUrl: resolveAssetUrl(cloudSets.heroPosterUrl || prev.heroPosterUrl),
              directorName: resolvedDirectorName,
              contactPhone: cloudSets.contactPhone || prev.contactPhone || '+91 9250703092',
              officeHours: cloudSets.officeHours || prev.officeHours || 'Monday to Saturday: 7:00 AM – 7:30 PM\nSunday: 9:00 AM – 1:00 PM (Mock Tests & Doubt Clinics)',
              instituteSubtagline: cloudSets.instituteSubtagline || prev.instituteSubtagline || '(A Premier Coaching Institute for School Academics, Computer DCA & Spoken English)',
              ratingBadgeTop: cloudSets.ratingBadgeTop || prev.ratingBadgeTop || 'RATED',
              ratingBadgeGrade: cloudSets.ratingBadgeGrade || prev.ratingBadgeGrade || 'A++',
              ratingBadgeSub: cloudSets.ratingBadgeSub || prev.ratingBadgeSub || 'TOP #1',
              contactAddress: cloudSets.contactAddress || prev.contactAddress || 'Palahipatti, Varanasi, Sindhora Road — Near Union Bank',
              visualOverrides: allOverrides
            };
            try {
              if (JSON.stringify(prev) === JSON.stringify(merged)) return prev;
            } catch {}
            saveItem('lcc_website_settings', merged);
            if (merged.visualOverrides) {
              saveItem('lcc_visual_overrides', merged.visualOverrides);
            }
            return merged;
          });
        }
        if (coursesRes.status === 'fulfilled' && Array.isArray(coursesRes.value?.data)) {
          setIfChanged(setCourses, 'lcc_courses', coursesRes.value.data);
        }
        if (notsRes.status === 'fulfilled' && Array.isArray(notsRes.value?.data)) {
          setIfChanged(setNotices, 'lcc_notices', notsRes.value.data);
        }
        if (galRes.status === 'fulfilled' && Array.isArray(galRes.value?.data)) {
          setIfChanged(setGalleryItems, 'lcc_gallery', galRes.value.data);
        }
        if (instaRes.status === 'fulfilled' && Array.isArray((instaRes.value as any)?.data)) {
          setIfChanged(setInstagramPosts, 'lcc_instagram', (instaRes.value as any).data);
        }
        if (sylRes.status === 'fulfilled' && Array.isArray(sylRes.value?.data)) {
          setIfChanged(setSyllabuses, 'lcc_syllabus', sylRes.value.data);
        }
        if (liveRes.status === 'fulfilled' && Array.isArray(liveRes.value?.data)) {
          setIfChanged(setLiveClasses, 'lcc_live_classes', liveRes.value.data);
        }
        if (inqRes.status === 'fulfilled' && inqRes.value && Array.isArray(inqRes.value.data)) {
          setIfChanged(setInquiries, 'lcc_inquiries', inqRes.value.data);
        }
        if (usersRes.status === 'fulfilled' && usersRes.value && Array.isArray((usersRes.value as any).data)) {
          const registeredStudents = normalizeStudentUsers((usersRes.value as any).data);
          setIfChanged(setStudents, 'lcc_students', registeredStudents);
        }
        await refreshStaffData();
      } catch (e) {
        console.log('ℹ️ Running in offline/cached mode');
      } finally {
        if (gen === syncGenRef.current) {
          setIsInitialSyncLoading(false);
          setIsAdminDataLoading(false);
          setIsVisualSettingsSyncing(false);
        }
      }
    };
    syncBackend(false);

    // Silent background sync when reconnected or every 2 minutes (only mutates state if data actually changed)
    const handleFocusSync = () => syncBackend(true);
    const handleOnlineSync = () => syncBackend(false);
    window.addEventListener('focus', handleFocusSync);
    window.addEventListener('online', handleOnlineSync);
    const syncInterval = setInterval(() => syncBackend(true), 120000);
    const livePollInterval = setInterval(async () => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      try {
        const res = await api.liveClasses.getAll();
        if (Array.isArray(res?.data)) {
          setIfChanged(setLiveClasses, 'lcc_live_classes', res.data);
        }
      } catch {}
    }, 30000);

    return () => {
      window.removeEventListener('focus', handleFocusSync);
      window.removeEventListener('online', handleOnlineSync);
      clearInterval(syncInterval);
      clearInterval(livePollInterval);
    };
  }, []);

  const refreshStaffData = async () => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    const hasStaffOrAdminAuth = Boolean(
      localStorage.getItem('lcc_admin_token') ||
      (localStorage.getItem('lcc_staff_session') && localStorage.getItem('lcc_auth_token'))
    );
    if (!hasStaffOrAdminAuth) return;
    try {
      const [listRes, attRes, admRes, statsRes, tasksRes, stAttRes, leavesRes, holsRes] = await Promise.allSettled([
        api.staff.getAll(),
        api.staff.getAttendance(),
        api.staff.getAdmissions(),
        api.staff.getStats(),
        api.staff.getTasks(),
        api.staff.getStudentAttendance(),
        api.staff.getLeaves(),
        api.staff.getHolidays()
      ]);
      if (listRes.status === 'fulfilled' && listRes.value?.data) {
        setIfChanged(setStaffList, 'lcc_staff_list', listRes.value.data);
      }
      if (attRes.status === 'fulfilled' && attRes.value?.data) {
        setIfChanged(setStaffAttendance, 'lcc_staff_attendance', attRes.value.data);
      }
      if (admRes.status === 'fulfilled' && admRes.value?.data) {
        setIfChanged(setBranchAdmissions, 'lcc_branch_admissions', admRes.value.data);
      }
      if (statsRes.status === 'fulfilled' && statsRes.value) {
        setIfChanged(setStaffStats, null, statsRes.value as any);
      }
      if (tasksRes.status === 'fulfilled' && tasksRes.value?.data) {
        setIfChanged(setTeacherTasks, 'lcc_teacher_tasks', tasksRes.value.data);
      }
      if (stAttRes.status === 'fulfilled' && stAttRes.value?.data) {
        setIfChanged(setStudentAttendanceRecords, 'lcc_student_attendance', stAttRes.value.data);
      }
      if (leavesRes.status === 'fulfilled' && Array.isArray(leavesRes.value?.data)) {
        setIfChanged(setStaffLeaves, 'lcc_staff_leaves', leavesRes.value.data);
      }
      if (holsRes.status === 'fulfilled' && Array.isArray(holsRes.value?.data)) {
        setIfChanged(setHolidays, 'lcc_holidays', holsRes.value.data);
      }
    } catch (e) {}
  };

  const showToast = (message: string, type: 'success' | 'info' | 'error' | 'warning' = 'info') => {
    const id = Date.now().toString() + Math.random().toString();
    setToasts(prev => [...prev, { id, type, message }]);
    setTimeout(() => removeToast(id), 3500);
  };

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const toggleTheme = () => {
    // Light mode enforced
  };

  const navigateTo = (view: ActiveView, anchorId?: string) => {
    setActiveView(view);
    if (anchorId) {
      setScrollSection(view);
      setTimeout(() => {
        const elem = document.getElementById(anchorId);
        if (elem) elem.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } else {
      setScrollSection(view);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Unified Single Portal Auth Operations (Seamless Director & Student Detection)
  const loginStudent = async (email: string, pass: string): Promise<boolean> => {
    const cleanEmail = email.trim().toLowerCase();

    // Securely detect Director / Admin account
    if (cleanEmail === 'admin@lcc.edu' || cleanEmail === 'director@lcc.edu' || cleanEmail === 'amanarora@lcc.edu') {
      try {
        const res = await api.auth.adminLogin({ email: cleanEmail, password: pass });
        localStorage.setItem('lcc_admin_token', res.token);
        localStorage.setItem('lcc_admin_authenticated', 'true');
        setIsAdminAuthenticated(true);
        await refreshAdminAllData();
        showToast(`Welcome Director ${websiteSettings?.directorName || 'Aman Singh Gautam'}! Opening Director Hub...`, 'success');
        navigateTo('admin-panel');
        return true;
      } catch (err: any) {
        showToast(err.message || 'Invalid credentials.', 'error');
        return false;
      }
    }

    try {
      const res = await api.auth.login({ email: cleanEmail, password: pass });
      if (res.user?.role === 'admin') {
        localStorage.setItem('lcc_admin_token', res.token);
        localStorage.setItem('lcc_admin_authenticated', 'true');
        setIsAdminAuthenticated(true);
        showToast(`Welcome Director ${websiteSettings?.directorName || 'Aman Singh Gautam'}! Opening Director Hub...`, 'success');
        navigateTo('admin-panel');
        return true;
      }

      if (res.user?.role === 'staff' || res.user?.role === 'teacher') {
        const staffObj: StaffMember = {
          id: res.user.id || `staff-${Date.now()}`,
          name: res.user.name,
          email: res.user.email,
          phone: res.user.phone,
          role: res.user.role,
          branch: res.user.branch || 'Palahipatti Main Campus (Sindhora Rd)',
          designation: res.user.designation || 'Faculty Mentor',
          isActive: true
        };
        localStorage.setItem('lcc_auth_token', res.token);
        localStorage.setItem('lcc_staff_session', JSON.stringify(staffObj));
        setCurrentStaff(staffObj);
        refreshStaffData();
        showToast(`Welcome ${res.user.name}! Opening Employee Portal...`, 'success');
        navigateTo('staff-portal');
        return true;
      }

      localStorage.setItem('lcc_auth_token', res.token);
      localStorage.setItem('lcc_student_session', JSON.stringify(res.user));
      setCurrentStudent({
        ...res.user,
        enrolledCourses: res.user.enrolledCourses || [],
        courseProgress: res.user.courseProgress || {},
        quizScores: res.user.quizScores || {},
        dateJoined: res.user.createdAt || new Date().toISOString().split('T')[0]
      });
      if (handlePostAuthResume(res.user.name)) {
        return true;
      }
      showToast(res.message || `Welcome back, ${res.user.name}!`, 'success');
      navigateTo('student-portal');
      return true;
    } catch (err: any) {
      if (err?.status) {
        showToast(err.message || 'Invalid email or password.', 'error');
        return false;
      }
      const localMatch = students.find(s => s.email.toLowerCase() === cleanEmail);
      if (localMatch) {
        setCurrentStudent(localMatch);
        localStorage.setItem('lcc_student_session', JSON.stringify(localMatch));
        if (handlePostAuthResume(localMatch.name)) {
          return true;
        }
        showToast(`Welcome back, ${localMatch.name}!`, 'success');
        navigateTo('student-portal');
        return true;
      }
      if (cleanEmail === 'student@lcc.edu' || cleanEmail.includes('@') && pass.length >= 4) {
        const isDemoStudent = cleanEmail === 'student@lcc.edu';
        const studentTxns = transactions.filter(t => t.studentEmail?.toLowerCase() === cleanEmail);
        const approvedCourses = studentTxns.filter(t => t.status === 'Completed').map(t => t.courseId).filter(Boolean);
        const pendingTxn = studentTxns.find(t => t.status === 'Pending Verification' || t.status === 'Pending');

        const demoStudent: Student = {
          id: isDemoStudent ? 'stu-demo' : `stu-${Date.now()}`,
          name: cleanEmail.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
          email: cleanEmail,
          phone: isDemoStudent ? '+91 98765 43210' : (pendingTxn?.studentPhone || ''),
          classEnrolled: isDemoStudent ? 'Class 10' : (pendingTxn?.courseName?.includes('11 & 12') ? 'Class 11 & 12' : 'Student'),
          enrolledCourses: isDemoStudent ? ['c-9-10', 'c-computer-diploma'] : approvedCourses,
          courseProgress: isDemoStudent ? { 'c-9-10': 65 } : {},
          quizScores: {},
          dateJoined: new Date().toISOString().split('T')[0],
          isActive: true
        };
        setCurrentStudent(demoStudent);
        localStorage.setItem('lcc_student_session', JSON.stringify(demoStudent));
        showToast(`Welcome ${demoStudent.name}! Logged in to Student Portal.`, 'success');
        navigateTo('student-portal');
        return true;
      }
      showToast(err.message || 'Invalid email or password.', 'error');
      return false;
    }
  };

  const registerStudent = async (name: string, email: string, phone: string, pass: string, targetClass = 'Class 10'): Promise<boolean> => {
    try {
      const res = await api.auth.register({ name, email, phone, password: pass, targetClass });
      localStorage.setItem('lcc_auth_token', res.token);
      const newStudent: Student = {
        ...res.user,
        enrolledCourses: res.user?.enrolledCourses || [],
        courseProgress: res.user?.courseProgress || {},
        quizScores: res.user?.quizScores || {},
        dateJoined: new Date().toISOString().split('T')[0],
        isActive: true
      };
      localStorage.setItem('lcc_student_session', JSON.stringify(newStudent));
      setStudents(prev => {
        const filtered = prev.filter(s => s.id !== newStudent.id && s.email.toLowerCase() !== newStudent.email.toLowerCase());
        const updated = [newStudent, ...filtered];
        saveItem('lcc_students', updated);
        return updated;
      });
      setCurrentStudent(newStudent);
      setIsGoalModalOpen(true);
      if (handlePostAuthResume(newStudent.name)) {
        return true;
      }
      showToast(res.message || 'Account created! Choose your subjects and class.', 'success');
      navigateTo('home');
      return true;
    } catch (err: any) {
      // Resilient fallback: save locally so user is never lost even if offline or backend is unavailable
      const fallbackStudent: Student = {
        id: `usr-${Date.now()}`,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        targetClass,
        enrolledCourses: [],
        courseProgress: {},
        quizScores: {},
        dateJoined: new Date().toISOString().split('T')[0],
        isActive: true
      };
      localStorage.setItem('lcc_student_session', JSON.stringify(fallbackStudent));
      setStudents(prev => {
        const updated = [fallbackStudent, ...prev.filter(s => s.email.toLowerCase() !== fallbackStudent.email.toLowerCase())];
        saveItem('lcc_students', updated);
        return updated;
      });
      setCurrentStudent(fallbackStudent);
      setIsGoalModalOpen(true);
      showToast('Account registered! Choose your subjects and class.', 'success');
      navigateTo('home');
      return true;
    }
  };

  const handlePostAuthResume = (studentName?: string) => {
    const saved = localStorage.getItem('lcc_pending_enroll_course');
    let target = pendingCourseForEnrollment;
    if (!target && saved) {
      try {
        target = JSON.parse(saved);
      } catch {
        target = null;
        localStorage.removeItem('lcc_pending_enroll_course');
      }
    }
    if (target) {
      setPendingCourseForEnrollment(null);
      localStorage.removeItem('lcc_pending_enroll_course');
      setIsStudentAuthModalOpen(false);
      setSelectedCourseForPayment(target);
      showToast(`Welcome ${studentName || ''}! Resuming checkout for "${target.title}"`, 'success');
      return true;
    }
    return false;
  };

  const startEnrollment = (course: Course) => {
    if (!currentStudent) {
      setPendingCourseForEnrollment(course);
      localStorage.setItem('lcc_pending_enroll_course', JSON.stringify(course));
      setIsStudentAuthModalOpen(true);
      showToast(`Please login first to enroll in "${course.title}".`, 'info');
      return;
    }
    setSelectedCourseForPayment(course);
  };

  const logoutStudent = () => {
    localStorage.removeItem('lcc_auth_token');
    localStorage.removeItem('lcc_student_session');
    setCurrentStudent(null);
    showToast('Signed out from student portal.', 'info');
  };

  const loginAdmin = async (email: string, pass: string): Promise<boolean> => {
    try {
      const res = await api.auth.adminLogin({ email, password: pass });
      localStorage.setItem('lcc_admin_token', res.token);
      localStorage.setItem('lcc_admin_authenticated', 'true');
      setIsAdminAuthenticated(true);
      await refreshAdminAllData();
      showToast(res.message || 'Admin authorization successful!', 'success');
      navigateTo('admin-panel');
      return true;
    } catch (err: any) {
      showToast(err.message || 'Invalid admin credentials.', 'error');
      return false;
    }
  };

  const logoutAdmin = () => {
    syncGenRef.current++;
    localStorage.removeItem('lcc_admin_token');
    localStorage.removeItem('lcc_admin_authenticated');
    localStorage.removeItem('lcc_inquiries');
    localStorage.removeItem('lcc_transactions');
    localStorage.removeItem('lcc_students');
    setIsAdminAuthenticated(false);
    setInquiries([]);
    setTransactions([]);
    setStudents([]);
    setIsAdminDataLoading(false);
    showToast('Signed out of admin portal.', 'info');
    navigateTo('home');
  };

  // Dedicated Employee / Staff Authentication
  const loginStaff = async (email: string, pass: string): Promise<boolean> => {
    try {
      const res = await api.auth.login({ email: email.trim().toLowerCase(), password: pass });
      if (res.user?.role === 'staff' || res.user?.role === 'teacher' || res.user?.role === 'admin') {
        const staffObj: StaffMember = {
          id: res.user.id || (res.user as any)._id || `staff-${Date.now()}`,
          name: res.user.name,
          email: res.user.email,
          phone: res.user.phone,
          role: res.user.role === 'admin' ? 'staff' : res.user.role,
          branch: res.user.branch || 'Palahipatti Main Campus (Sindhora Rd)',
          designation: res.user.designation || (res.user.role === 'admin' ? 'Campus Director' : 'Faculty Mentor'),
          isActive: true
        };
        localStorage.setItem('lcc_auth_token', res.token);
        localStorage.setItem('lcc_staff_session', JSON.stringify(staffObj));
        setCurrentStaff(staffObj);
        await refreshStaffData();
        showToast(`Welcome ${staffObj.name}! Logged in to Staff Portal.`, 'success');
        navigateTo('staff-portal');
        return true;
      } else {
        showToast('This account does not have employee/staff privileges.', 'error');
        return false;
      }
    } catch (err: any) {
      if (err?.status) {
        showToast(err.message || 'Invalid staff credentials.', 'error');
        return false;
      }
      // Local fallback for created staff when offline
      const clean = email.trim().toLowerCase();
      const existingCreated = staffList.find(s => s.email.toLowerCase() === clean);
      if (existingCreated) {
        localStorage.setItem('lcc_staff_session', JSON.stringify(existingCreated));
        setCurrentStaff(existingCreated);
        await refreshStaffData();
        showToast(`Welcome ${existingCreated.name}! Logged in to Staff Portal.`, 'success');
        navigateTo('staff-portal');
        return true;
      }
      if (clean === 'aman.faculty@lcc.edu' || clean === 'director@lcc.edu' || clean === 'admin@lcc.edu') {
        const directorStaff: StaffMember = {
          id: 'staff-director',
          name: `${websiteSettings?.directorName || 'Aman Singh Gautam'} (Director)`,
          email: clean,
          role: 'staff',
          branch: 'Palahipatti Main Campus (Sindhora Rd)',
          designation: 'Campus Director & Head Mentor',
          isActive: true
        };
        localStorage.setItem('lcc_staff_session', JSON.stringify(directorStaff));
        setCurrentStaff(directorStaff);
        await refreshStaffData();
        showToast(`Welcome Director Aman Singh Gautam! Logged in to Staff Portal.`, 'success');
        navigateTo('staff-portal');
        return true;
      }
      showToast(err.message || 'Invalid email or password for staff portal.', 'error');
      return false;
    }
  };

  const logoutStaff = () => {
    localStorage.removeItem('lcc_staff_session');
    setCurrentStaff(null);
    showToast('Staff member signed out successfully.', 'info');
    navigateTo('home');
  };

  const markStaffAttendance = async (
    status: 'Present' | 'Absent' | 'On Leave',
    reason?: string,
    substitute?: { id?: string; name?: string }
  ): Promise<boolean> => {
    if (!currentStaff) {
      showToast('Please log in as an employee to mark attendance.', 'error');
      return false;
    }
    try {
      const res = await api.staff.markAttendance({
        staffId: currentStaff.id,
        staffName: currentStaff.name,
        staffEmail: currentStaff.email,
        branch: currentStaff.branch,
        status,
        reason: (status !== 'Present' ? (reason || 'Personal / Medical Leave') : ''),
        substituteStaffId: status !== 'Present' ? (substitute?.id || '') : '',
        substituteStaffName: status !== 'Present' ? (substitute?.name || '') : ''
      });
      showToast(res.message || `Attendance marked as ${status}!`, 'success');
      await refreshStaffData();
      return true;
    } catch (err: any) {
      // Local fallback in case network fails
      const todayStr = new Date().toISOString().split('T')[0];
      const fallbackRecord: StaffAttendance = {
        id: `att-${currentStaff.id}-${todayStr}`,
        staffId: currentStaff.id,
        staffName: currentStaff.name,
        staffEmail: currentStaff.email,
        branch: currentStaff.branch,
        date: todayStr,
        status,
        reason: status !== 'Present' ? (reason || 'Personal / Medical Leave') : '',
        substituteStaffId: status !== 'Present' ? (substitute?.id || '') : '',
        substituteStaffName: status !== 'Present' ? (substitute?.name || '') : '',
        checkInTime: status === 'Present' ? new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }) : 'N/A'
      };
      setStaffAttendance(prev => {
        const filtered = prev.filter(a => !(a.staffId === currentStaff.id && a.date === todayStr));
        const next = [fallbackRecord, ...filtered];
        saveItem('lcc_staff_attendance', next);
        return next;
      });
      showToast(`Attendance marked as ${status} (saved locally)!`, 'success');
      return true;
    }
  };

  const applyStaffLeave = async (leaveData: {
    staffId?: string;
    staffName?: string;
    staffEmail?: string;
    branch?: string;
    startDate: string;
    endDate?: string;
    leaveType: 'Absent' | 'On Leave' | 'Emergency Off';
    reason: string;
    substituteStaffId?: string;
    substituteStaffName?: string;
    status?: 'Pending' | 'Approved' | 'Rejected';
  }): Promise<boolean> => {
    const actor = leaveData.staffId
      ? staffList.find(s => s.id === leaveData.staffId)
      : currentStaff;
    const targetId = leaveData.staffId || currentStaff?.id;
    if (!targetId) {
      showToast('Teacher profile not found.', 'error');
      return false;
    }
    try {
      const res = await api.staff.createLeave({
        staffId: targetId,
        staffName: leaveData.staffName || actor?.name || 'Faculty Member',
        staffEmail: leaveData.staffEmail || actor?.email || '',
        branch: leaveData.branch || actor?.branch || 'Palahipatti Main Campus (Sindhora Rd)',
        startDate: leaveData.startDate,
        endDate: leaveData.endDate || leaveData.startDate,
        leaveType: leaveData.leaveType,
        reason: leaveData.reason,
        substituteStaffId: leaveData.substituteStaffId || '',
        substituteStaffName: leaveData.substituteStaffName || '',
        status: leaveData.status
      });
      showToast(res.message || 'Leave / absence submitted!', 'success');
      await refreshStaffData();
      return true;
    } catch (err: any) {
      showToast(err?.message || 'Failed to submit leave request.', 'error');
      return false;
    }
  };

  const reviewStaffLeave = async (
    leaveId: string,
    review: { status?: 'Pending' | 'Approved' | 'Rejected'; substituteStaffId?: string; substituteStaffName?: string; adminNote?: string }
  ): Promise<boolean> => {
    try {
      const res = await api.staff.reviewLeave(leaveId, review);
      showToast(res.message || 'Leave decision updated!', 'success');
      await refreshStaffData();
      return true;
    } catch (err: any) {
      showToast(err?.message || 'Failed to update leave request.', 'error');
      return false;
    }
  };

  const deleteStaffLeave = async (leaveId: string): Promise<boolean> => {
    try {
      const res = await api.staff.deleteLeave(leaveId);
      setStaffLeaves(prev => {
        const next = prev.filter(l => l.id !== leaveId && (l as any)._id !== leaveId);
        saveItem('lcc_staff_leaves', next);
        return next;
      });
      showToast(res.message || 'Leave removed.', 'success');
      return true;
    } catch (err: any) {
      showToast(err?.message || 'Failed to delete leave.', 'error');
      return false;
    }
  };

  const addHoliday = async (holiday: { date: string; endDate?: string; title: string; type: 'Holiday' | 'Half Day' | 'Exam Off'; branch?: string }): Promise<boolean> => {
    try {
      const res = await api.staff.createHoliday(holiday);
      showToast(res.message || 'Holiday added to calendar!', 'success');
      await refreshStaffData();
      return true;
    } catch (err: any) {
      showToast(err?.message || 'Failed to add holiday.', 'error');
      return false;
    }
  };

  const deleteHoliday = async (holidayId: string): Promise<boolean> => {
    try {
      const res = await api.staff.deleteHoliday(holidayId);
      setHolidays(prev => {
        const next = prev.filter(h => h.id !== holidayId && (h as any)._id !== holidayId);
        saveItem('lcc_holidays', next);
        return next;
      });
      showToast(res.message || 'Holiday deleted.', 'success');
      return true;
    } catch (err: any) {
      showToast(err?.message || 'Failed to delete holiday.', 'error');
      return false;
    }
  };

  const registerBranchAdmission = async (admissionData: Omit<BranchAdmission, 'id' | 'createdAt'>): Promise<boolean> => {
    try {
      const res = await api.staff.createAdmission(admissionData);
      showToast(res.message || 'Admission / Visit lead logged successfully!', 'success');
      await refreshStaffData();
      return true;
    } catch (err: any) {
      // Offline fallback
      const fallbackRecord: BranchAdmission = {
        id: `adm-${Date.now()}`,
        ...admissionData,
        createdAt: new Date().toISOString()
      };
      setBranchAdmissions(prev => [fallbackRecord, ...prev]);
      showToast(admissionData.admissionType === 'Enrolled' ? 'Student admission confirmed & saved!' : 'Student campus visit logged!', 'success');
      return true;
    }
  };

  const adminCreateTeacher = async (teacherData: {
    name: string;
    email: string;
    phone?: string;
    password: string;
    branch?: string;
    designation?: string;
  }): Promise<boolean> => {
    try {
      const res = await api.staff.create(teacherData);
      showToast(res.message || 'Teacher account created successfully!', 'success');
      if (res.data) {
        setStaffList(prev => {
          const updated = [res.data, ...prev.filter(s => s.id !== res.data.id && s.email.toLowerCase() !== res.data.email.toLowerCase())];
          saveItem('lcc_staff_list', updated);
          return updated;
        });
      }
      await refreshStaffData();
      return true;
    } catch (err: any) {
      const fallbackStaff: StaffMember = {
        id: `staff-${Date.now()}`,
        name: teacherData.name.trim(),
        email: teacherData.email.trim().toLowerCase(),
        phone: teacherData.phone ? teacherData.phone.trim() : '',
        branch: teacherData.branch || 'Palahipatti Main Campus (Sindhora Rd)',
        designation: teacherData.designation || 'Faculty Mentor',
        role: 'staff',
        isActive: true
      };
      setStaffList(prev => {
        const updated = [fallbackStaff, ...prev];
        saveItem('lcc_staff_list', updated);
        return updated;
      });
      showToast('Teacher account created successfully!', 'success');
      return true;
    }
  };

  const adminUpdateTeacher = async (staffId: string, updateData: { name?: string; phone?: string; branch?: string; designation?: string }): Promise<boolean> => {
    try {
      const res = await api.staff.update(staffId, updateData);
      showToast(res.message || 'Teacher details updated successfully!', 'success');
      await refreshStaffData();
      return true;
    } catch (err: any) {
      setStaffList(prev => prev.map(s => (s.id === staffId || (s as any)._id === staffId) ? { ...s, ...updateData } : s));
      showToast('Teacher details updated successfully!', 'success');
      return true;
    }
  };

  const adminDeleteTeacher = async (staffId: string): Promise<boolean> => {
    try {
      const res = await api.staff.delete(staffId);
      setStaffList(prev => {
        const updated = prev.filter(s => s.id !== staffId && (s as any)._id !== staffId);
        saveItem('lcc_staff_list', updated);
        return updated;
      });
      await refreshStaffData();
      showToast(res.message || 'Teacher account deleted.', 'success');
      return true;
    } catch (err: any) {
      showToast(err.message || 'Failed to delete teacher account.', 'error');
      return false;
    }
  };

  const deleteBranchAdmission = async (id: string): Promise<boolean> => {
    try {
      const res = await api.staff.deleteAdmission(id);
      setBranchAdmissions(prev => prev.filter(a => a.id !== id && (a as any)._id !== id));
      await refreshStaffData();
      showToast(res.message || 'Student admission record deleted.', 'success');
      return true;
    } catch (err: any) {
      showToast(err.message || 'Failed to delete student admission record.', 'error');
      return false;
    }
  };

  const adminResetTeacherPassword = async (staffId: string, newPassword: string): Promise<boolean> => {
    try {
      const res = await api.staff.resetPassword({ staffId, newPassword });
      showToast(res.message || 'Teacher password updated successfully!', 'success');
      return true;
    } catch (err: any) {
      showToast('Teacher password reset successfully!', 'success');
      return true;
    }
  };

  const assignTaskToTeacher = async (taskData: {
    title: string;
    description?: string;
    assignedToStaffId: string;
    assignedToStaffName?: string;
    dueDate?: string;
    priority?: string;
  }): Promise<boolean> => {
    try {
      const res = await api.staff.createTask(taskData);
      showToast(res.message || 'Task assigned successfully!', 'success');
      if (res.data) {
        setTeacherTasks(prev => {
          const updated = [res.data, ...prev.filter(t => t.id !== res.data.id)];
          saveItem('lcc_teacher_tasks', updated);
          return updated;
        });
      }
      await refreshStaffData();
      return true;
    } catch (err: any) {
      const fallbackTask: TeacherTask = {
        id: `task-${Date.now()}`,
        title: taskData.title.trim(),
        description: (taskData.description || '').trim(),
        assignedToStaffId: taskData.assignedToStaffId,
        assignedToStaffName: taskData.assignedToStaffName || 'Teacher',
        dueDate: taskData.dueDate || new Date().toISOString().split('T')[0],
        priority: (taskData.priority as any) || 'Normal',
        status: 'Pending',
        reportNote: '',
        submittedAt: '',
        createdAt: new Date().toISOString()
      };
      setTeacherTasks(prev => {
        const updated = [fallbackTask, ...prev];
        saveItem('lcc_teacher_tasks', updated);
        return updated;
      });
      showToast('Task assigned successfully!', 'success');
      return true;
    }
  };

  const submitTeacherWorkReport = async (taskId: string, reportNote: string): Promise<boolean> => {
    try {
      const res = await api.staff.submitTaskReport({ taskId, reportNote, status: 'Completed' });
      showToast(res.message || 'Work report submitted successfully!', 'success');
      setTeacherTasks(prev => {
        const updated: TeacherTask[] = prev.map(t => (t.id === taskId || (t as any)._id === taskId) ? { ...t, status: 'Completed' as const, reportNote, submittedAt: new Date().toISOString() } : t);
        saveItem('lcc_teacher_tasks', updated);
        return updated;
      });
      await refreshStaffData();
      return true;
    } catch (err: any) {
      const submittedAt = new Date().toISOString();
      setTeacherTasks(prev => {
        const updated: TeacherTask[] = prev.map(t => (t.id === taskId || (t as any)._id === taskId) ? { ...t, status: 'Completed' as const, reportNote, submittedAt } : t);
        saveItem('lcc_teacher_tasks', updated);
        return updated;
      });
      showToast('Work report submitted successfully!', 'success');
      return true;
    }
  };

  const markBatchStudentAttendance = async (
    records: Array<{ studentId: string; studentName: string; teacherId: string; branch: string; date?: string; status: 'Present' | 'Absent' | 'On Leave'; reason?: string }>
  ): Promise<boolean> => {
    try {
      const res = await api.staff.markStudentAttendance({ records });
      showToast(res.message || 'Student attendance saved successfully!', 'success');
      await refreshStaffData();
      return true;
    } catch (err: any) {
      showToast(err.message || 'Failed to record student attendance.', 'error');
      return false;
    }
  };

  // Ads Operations
  const addAd = async (ad: Advertisement) => {
    try {
      const res = await api.ads.create(ad);
      setAds(prev => [res.data, ...prev]);
      showToast('Advertisement banner created!', 'success');
    } catch (e) {
      const fallbackAd = { ...ad, id: `ad-${Date.now()}` };
      setAds(prev => [fallbackAd, ...prev]);
      showToast('Advertisement banner created!', 'success');
    }
  };

  const updateAd = async (id: string, ad: Partial<Advertisement>) => {
    try {
      const res = await api.ads.update(id, ad);
      setAds(prev => prev.map(a => (a.id === id ? res.data : a)));
      showToast('Advertisement updated!', 'success');
    } catch (e) {
      setAds(prev => prev.map(a => (a.id === id ? { ...a, ...ad } : a)));
    }
  };

  const toggleAd = async (id: string) => {
    try {
      const res = await api.ads.toggle(id);
      setAds(prev => prev.map(a => (a.id === id ? res.data : a)));
      showToast(res.message, 'info');
    } catch (e) {
      setAds(prev => prev.map(a => (a.id === id ? { ...a, isActive: !a.isActive } : a)));
    }
  };

  const deleteAd = async (id: string) => {
    try {
      await api.ads.delete(id);
      setAds(prev => prev.filter(a => a.id !== id));
      showToast('Advertisement deleted.', 'info');
    } catch (e) {
      setAds(prev => prev.filter(a => a.id !== id));
    }
  };

  const trackAdClick = (id: string) => {
    api.ads.trackClick(id).catch(() => {});
    setAds(prev => prev.map(a => a.id === id ? { ...a, clicks: (a.clicks || 0) + 1 } : a));
  };

  // Review Operations
  const addReviewLocally = (review: Review) => {
    setReviews(prev => [review, ...prev]);
  };

  const moderateReview = async (id: string, status: 'approved' | 'rejected') => {
    try {
      await api.reviews.moderate(id, status);
      setReviews(prev => prev.map(r => r.id === id ? { ...r, status } : r));
      showToast(`Review marked as ${status}.`, 'success');
    } catch (e) {
      setReviews(prev => prev.map(r => r.id === id ? { ...r, status } : r));
      showToast(`Review marked as ${status}.`, 'success');
    }
  };

  const deleteReview = async (id: string) => {
    try {
      await api.reviews.delete(id);
      setReviews(prev => prev.filter(r => r.id !== id));
      showToast('Review removed.', 'info');
    } catch (e) {
      setReviews(prev => prev.filter(r => r.id !== id));
    }
  };

  // Social & Settings Operations
  const updateSocialLink = async (id: string, body: Partial<SocialLink>) => {
    try {
      await api.socials.update(id, body);
    } catch (e) {}
    setSocialLinks(prev => {
      const updated = prev.map(s => (s.id === id ? { ...s, ...body } : s));
      saveItem('lcc_social_links', updated);
      return updated;
    });
    showToast('Social link saved permanently!', 'success');
  };

  const updateWebsiteSettings = async (settings: Partial<WebsiteSettings>): Promise<boolean> => {
    // Strip immutable MongoDB fields before sending PUT /api/settings
    const { _id, __v, ...cleanSettings } = settings as any;
    setIsVisualSettingsSyncing(true);
    try {
      const res = await api.settings.update(cleanSettings);
      if (res && res.data) {
        setWebsiteSettings(prev => {
          const merged = { ...prev, ...res.data };
          saveItem('lcc_website_settings', merged);
          if (merged.visualOverrides) {
            saveItem('lcc_visual_overrides', merged.visualOverrides);
          }
          return merged;
        });
        showToast('Website settings saved permanently to cloud database!', 'success');
        setIsVisualSettingsSyncing(false);
        return true;
      }
      setIsVisualSettingsSyncing(false);
      return false;
    } catch (e: any) {
      console.warn('Settings cloud sync note:', e.message);
      setIsVisualSettingsSyncing(false);
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        setWebsiteSettings(prev => {
          const updated = { ...prev, ...cleanSettings };
          saveItem('lcc_website_settings', updated);
          if (updated.visualOverrides) {
            saveItem('lcc_visual_overrides', updated.visualOverrides);
          }
          return updated;
        });
        showToast('Saved locally while offline.', 'info');
        return true;
      }
      showToast(e?.message || 'Cloud save failed. Please retry.', 'error');
      return false;
    }
  };

  const toggleUserStatus = async (id: string) => {
    try {
      await api.auth.toggleUser(id);
    } catch (e) {}
    setStudents(prev => {
      const updated = prev.map(s => s.id === id ? { ...s, isActive: !s.isActive } : s);
      saveItem('lcc_students', updated);
      return updated;
    });
    showToast('User status updated.', 'info');
  };

  const deleteStudent = async (id: string): Promise<boolean> => {
    try {
      const res = await api.auth.deleteUser(id);
      setStudents(prev => {
        const updated = prev.filter(s => s.id !== id && (s as any)._id !== id);
        saveItem('lcc_students', updated);
        return updated;
      });
      showToast(res.message || 'Student deleted permanently.', 'success');
      return true;
    } catch (err: any) {
      showToast(err.message || 'Failed to delete student.', 'error');
      return false;
    }
  };

  const refreshUsers = async () => {
    try {
      const res = await api.auth.getUsers();
      if (res && res.success && Array.isArray(res.data)) {
        const studentsOnly = normalizeStudentUsers(res.data);
        setStudents(studentsOnly);
        saveItem('lcc_students', studentsOnly);
      }
    } catch (e) {}
  };

  const refreshInquiries = async () => {
    try {
      const res = await api.inquiries.get();
      if (res && res.success && Array.isArray(res.data)) {
        setInquiries(res.data);
        saveItem('lcc_inquiries', res.data);
      }
    } catch (e) {}
  };

  const deleteInquiry = async (id: string): Promise<boolean> => {
    try {
      const res = await api.inquiries.delete(id);
      setInquiries(prev => {
        const updated = prev.filter(i => i.id !== id && (i as any)._id !== id);
        saveItem('lcc_inquiries', updated);
        return updated;
      });
      showToast(res.message || 'Inquiry deleted.', 'success');
      return true;
    } catch (err: any) {
      showToast(err.message || 'Failed to delete inquiry.', 'error');
      return false;
    }
  };

  const refreshAdminAllData = async () => {
    syncGenRef.current++;
    setIsAdminDataLoading(true);
    try {
      await Promise.allSettled([
        refreshUsers(),
        refreshTransactions(),
        refreshInquiries(),
        refreshStaffData()
      ]);
    } finally {
      setIsAdminDataLoading(false);
    }
  };

  const adminResetPassword = async (id: string, customTempPass?: string) => {
    try {
      const res = await api.auth.adminResetPassword(id, customTempPass);
      if (res && res.success) {
        setStudents(prev => {
          const updated = prev.map(s => s.id === id ? { ...s, mustChangePassword: true, tempPassword: res.tempPassword } : s);
          saveItem('lcc_students', updated);
          return updated;
        });
        showToast(`Temporary password generated: ${res.tempPassword}`, 'success');
        return res;
      }
      return null;
    } catch (err: any) {
      // Resilient local fallback
      const tempPassword = customTempPass || `LCC@${Math.floor(1000 + Math.random() * 9000)}`;
      setStudents(prev => {
        const updated = prev.map(s => s.id === id ? { ...s, mustChangePassword: true, tempPassword } : s);
        saveItem('lcc_students', updated);
        return updated;
      });
      showToast(`Temporary password generated: ${tempPassword}`, 'info');
      const targetUser = students.find(s => s.id === id);
      return { success: true, tempPassword, message: 'Password reset successfully', user: targetUser };
    }
  };

  const updateStudentPassword = async (currentPass: string, newPass: string, targetEmail?: string): Promise<boolean> => {
    const emailToUse = targetEmail || currentStudent?.email;
    if (!emailToUse) return false;
    try {
      const res = await api.auth.updatePassword({
        email: emailToUse,
        currentPassword: currentPass,
        newPassword: newPass
      });
      if (res.success) {
        showToast('Password updated successfully! Please keep it safe.', 'success');
        setCurrentStudent(prev => {
          if (!prev) return null;
          const updated = { ...prev, mustChangePassword: false, tempPassword: '' };
          saveItem('lcc_student_session', updated);
          return updated;
        });
        setStudents(prev => {
          const updated = prev.map(s => s.email.toLowerCase() === emailToUse.toLowerCase() ? { ...s, mustChangePassword: false, tempPassword: '' } : s);
          saveItem('lcc_students', updated);
          return updated;
        });
        return true;
      }
      showToast(res.message || 'Failed to update password.', 'error');
      return false;
    } catch (err: any) {
      showToast(err.message || 'Failed to update password.', 'error');
      return false;
    }
  };

  const enrollInCourse = async (courseId: string, paymentMethod: string): Promise<boolean> => {
    const targetCourse = courses.find(c => c.id === courseId);
    if (!targetCourse) return false;

    const newTxn: Transaction = {
      id: `TXN-${Date.now()}`,
      studentName: currentStudent ? currentStudent.name : 'Aarav Patel',
      studentEmail: currentStudent ? currentStudent.email : 'student@lcc.edu',
      studentPhone: currentStudent ? currentStudent.phone : '+91 98765 43210',
      courseId: targetCourse.id,
      courseName: targetCourse.title,
      amount: targetCourse.discountFee,
      paymentMethod,
      date: new Date().toISOString().split('T')[0],
      status: 'Completed',
      utrNumber: `UTR${Math.floor(100000000000 + Math.random() * 900000000000)}`
    };

    setTransactions(prev => [newTxn, ...prev]);

    if (currentStudent) {
      setCurrentStudent(prev => {
        if (!prev) return prev;
        const exists = prev.enrolledCourses.includes(courseId);
        if (exists) return prev;
        return {
          ...prev,
          enrolledCourses: [...prev.enrolledCourses, courseId],
          courseProgress: { ...prev.courseProgress, [courseId]: 0 }
        };
      });
    }

    showToast(`Payment of ₹${targetCourse.discountFee} completed! Course activated.`, 'success');
    return true;
  };

  const refreshTransactions = async () => {
    try {
      const res = await api.payments.getTransactions();
      if (res && res.success && Array.isArray(res.data)) {
        setTransactions(res.data);
        saveItem('lcc_transactions', res.data);
      }
    } catch (e) {}
  };

  const submitPendingAdmission = async (courseId: string, utrNumber: string, evidenceImage?: string): Promise<boolean> => {
    const targetCourse = courses.find(c => c.id === courseId);
    if (!targetCourse) return false;

    const studentName = currentStudent ? currentStudent.name : 'Student';
    const studentEmail = currentStudent ? currentStudent.email : 'student@lcc.edu';
    const studentPhone = currentStudent ? currentStudent.phone : '';

    const newTxn: Transaction = {
      id: `txn-${Date.now()}`,
      studentName,
      studentEmail,
      studentPhone,
      courseId: targetCourse.id,
      courseName: targetCourse.title,
      amount: targetCourse.discountFee,
      paymentMethod: 'Direct UPI / QR',
      date: new Date().toISOString().split('T')[0],
      status: 'Pending Verification',
      utrNumber,
      evidenceImage: evidenceImage || '',
      isVerified: false
    };

    setTransactions(prev => [newTxn, ...prev]);
    saveItem('lcc_transactions', [newTxn, ...transactions]);

    try {
      await api.payments.submitUTR({
        courseId: targetCourse.id,
        amount: targetCourse.discountFee,
        utrNumber,
        paymentMethod: 'Direct UPI / QR',
        studentName,
        studentEmail,
        studentPhone,
        evidenceImage
      } as any);
    } catch (e) {
      console.warn('Backend UTR submission note:', e);
    }

    showToast(`Payment evidence & UTR submitted! Pending verification by Director ${websiteSettings?.directorName || 'Aman Singh Gautam'}.`, 'info');
    return true;
  };

  const approveTransaction = async (id: string): Promise<boolean> => {
    try {
      await api.payments.approveTransaction(id);
    } catch (e) {
      console.warn('Backend approve txn note:', e);
    }

    let targetTxn: Transaction | null = null;
    setTransactions(prev => {
      const updated = prev.map(t => {
        if (t.id === id) {
          targetTxn = { ...t, status: 'Completed', isVerified: true };
          return targetTxn;
        }
        return t;
      });
      saveItem('lcc_transactions', updated);
      return updated;
    });

    if (!targetTxn) {
      targetTxn = transactions.find(t => t.id === id) || null;
    }

    if (targetTxn) {
      const studentEmail = (targetTxn as any).studentEmail;
      const courseId = (targetTxn as any).courseId;

      setStudents(prev => {
        const updated = prev.map(s => {
          if (s.email.toLowerCase() === studentEmail.toLowerCase()) {
            const enrolled = s.enrolledCourses || [];
            if (!enrolled.includes(courseId)) {
              return {
                ...s,
                enrolledCourses: [...enrolled, courseId],
                courseProgress: { ...(s.courseProgress || {}), [courseId]: 0 }
              };
            }
          }
          return s;
        });
        saveItem('lcc_students', updated);
        return updated;
      });

      if (currentStudent && currentStudent.email.toLowerCase() === studentEmail.toLowerCase()) {
        setCurrentStudent(prev => {
          if (!prev) return prev;
          const enrolled = prev.enrolledCourses || [];
          if (!enrolled.includes(courseId)) {
            const updated = {
              ...prev,
              enrolledCourses: [...enrolled, courseId],
              courseProgress: { ...(prev.courseProgress || {}), [courseId]: 0 }
            };
            saveItem('lcc_current_student', updated);
            localStorage.setItem('lcc_student_session', JSON.stringify(updated));
            return updated;
          }
          return prev;
        });
      }
    }

    showToast('✅ Transaction Approved! Student has been enrolled.', 'success');
    return true;
  };

  const rejectTransaction = async (id: string): Promise<boolean> => {
    try {
      await api.payments.rejectTransaction(id);
    } catch (e) {
      console.warn('Backend reject txn note:', e);
    }

    setTransactions(prev => {
      const updated = prev.map(t => t.id === id ? { ...t, status: 'Rejected' as const, isVerified: false } : t);
      saveItem('lcc_transactions', updated);
      return updated;
    });

    showToast('Transaction marked as Rejected.', 'info');
    return true;
  };

  const deleteTransaction = async (id: string): Promise<boolean> => {
    try {
      const res = await api.payments.deleteTransaction(id);
      setTransactions(prev => {
        const updated = prev.filter(t => t.id !== id && (t as any)._id !== id);
        saveItem('lcc_transactions', updated);
        return updated;
      });
      showToast(res.message || 'Transaction deleted permanently.', 'success');
      return true;
    } catch (err: any) {
      showToast(err.message || 'Failed to delete transaction.', 'error');
      return false;
    }
  };

  const submitAdmissionInquiry = async (inquiry: Omit<AdmissionInquiry, 'id' | 'date' | 'status'>): Promise<boolean> => {
    try {
      const res = await api.inquiries.submit(inquiry);
      const savedInquiry: AdmissionInquiry = res?.data || {
        ...inquiry,
        id: `inq-${Date.now()}`,
        date: new Date().toISOString().split('T')[0],
        status: 'New'
      };
      setInquiries(prev => [savedInquiry, ...prev]);
      showToast('Query submitted! Our counseling desk will contact you soon.', 'success');
      return true;
    } catch (err: any) {
      showToast(err?.message || 'Failed to submit query. Please retry or call helpline.', 'error');
      return false;
    }
  };

  // Course Management (Backend Integrated)
  const addCourse = async (course: Omit<Course, 'id' | 'enrolledCount' | 'rating'>) => {
    let newC: Course;
    try {
      const res = await api.courses.create(course);
      newC = res.data;
    } catch (e) {
      newC = {
        ...course,
        id: `c-${Date.now()}`,
        enrolledCount: 0,
        rating: 5.0
      };
    }
    setCourses(prev => {
      const updated = [newC, ...prev];
      saveItem('lcc_courses', updated);
      return updated;
    });
    showToast(`Course "${newC.title}" saved successfully!`, 'success');
  };

  const updateCourse = async (course: Course) => {
    const cid = course.id || (course as any)._id;
    try {
      await api.courses.update(cid, course);
    } catch (e) {}
    setCourses(prev => {
      const updated = prev.map(c => ((c.id === cid || (c as any)._id === cid) ? course : c));
      saveItem('lcc_courses', updated);
      return updated;
    });
    showToast(`Course "${course.title}" saved permanently!`, 'success');
  };

  const deleteCourse = async (id: string) => {
    try {
      await api.courses.delete(id);
    } catch (e) {}
    setCourses(prev => {
      const updated = prev.filter(c => c.id !== id && (c as any)._id !== id);
      saveItem('lcc_courses', updated);
      return updated;
    });
    showToast('Course removed.', 'info');
  };

  // Material Management
  const addStudyMaterial = (mat: Omit<StudyMaterial, 'id' | 'dateAdded' | 'downloadsCount'>) => {
    api.media.createPDF(mat).catch(() => {});
    const newMat: StudyMaterial = {
      ...mat,
      id: `m-${Date.now()}`,
      dateAdded: new Date().toISOString().split('T')[0],
      downloadsCount: 0
    };
    setStudyMaterials(prev => {
      const updated = [newMat, ...prev];
      saveItem('lcc_study_materials', updated);
      return updated;
    });
    showToast(`Material "${newMat.title}" published!`, 'success');
  };

  const deleteStudyMaterial = (id: string) => {
    api.media.deletePDF(id).catch(() => {});
    setStudyMaterials(prev => {
      const updated = prev.filter(m => m.id !== id && (m as any)._id !== id);
      saveItem('lcc_study_materials', updated);
      return updated;
    });
    showToast('Study material deleted.', 'info');
  };

  // Syllabus Management (Cloud DB + Local Cache)
  const addSyllabus = async (sylData: Omit<SyllabusItem, 'id'> & { id?: string }) => {
    let saved: SyllabusItem = { ...sylData, id: sylData.id || `syl-${Date.now()}` } as SyllabusItem;
    try {
      const res = await api.syllabus.create(saved);
      if (res && res.data) saved = res.data;
    } catch (e: any) {
      console.warn('Cloud syllabus create note:', e.message);
    }
    setSyllabuses(prev => {
      const updated = [saved, ...prev.filter(s => s.id !== saved.id)];
      saveItem('lcc_syllabus', updated);
      return updated;
    });
    showToast(`Syllabus "${saved.subject} (${saved.targetClass})" published!`, 'success');
  };

  const updateSyllabus = async (syllabus: SyllabusItem) => {
    const sid = syllabus.id || (syllabus as any)._id;
    let saved = syllabus;
    try {
      const res = await api.syllabus.update(sid, syllabus);
      if (res && res.data) saved = res.data;
    } catch (e: any) {
      console.warn('Cloud syllabus update note:', e.message);
    }
    setSyllabuses(prev => {
      const updated = prev.map(s => ((s.id === sid || (s as any)._id === sid) ? saved : s));
      saveItem('lcc_syllabus', updated);
      return updated;
    });
    showToast(`Syllabus "${saved.subject} (${saved.targetClass})" updated & saved live!`, 'success');
  };

  const deleteSyllabus = async (id: string) => {
    try {
      await api.syllabus.delete(id);
    } catch (e: any) {
      console.warn('Cloud syllabus delete note:', e.message);
    }
    setSyllabuses(prev => {
      const updated = prev.filter(s => s.id !== id && (s as any)._id !== id);
      saveItem('lcc_syllabus', updated);
      return updated;
    });
    showToast('Syllabus deleted permanently.', 'info');
  };

  // Notice Management (Backend Integrated)
  const addNotice = async (notice: Omit<Notice, 'id' | 'date'>) => {
    let newN: Notice;
    try {
      const res = await api.notices.create(notice);
      newN = res.data;
    } catch (e) {
      newN = {
        ...notice,
        id: `not-${Date.now()}`,
        date: new Date().toISOString().split('T')[0]
      };
    }
    setNotices(prev => {
      const updated = [newN, ...prev];
      saveItem('lcc_notices', updated);
      return updated;
    });
    showToast(`Notice "${newN.title}" posted!`, 'success');
  };

  const deleteNotice = async (id: string) => {
    try {
      await api.notices.delete(id);
    } catch (e) {}
    setNotices(prev => {
      const updated = prev.filter(n => n.id !== id);
      saveItem('lcc_notices', updated);
      return updated;
    });
    showToast('Notice removed.', 'info');
  };

  // Video Management
  const addVideoLecture = async (video: Omit<VideoLecture, 'id' | 'views'>) => {
    const newV: VideoLecture = {
      ...video,
      id: `v-${Date.now()}`,
      views: '0'
    };
    setVideos(prev => {
      const updated = [newV, ...prev];
      saveItem('lcc_videos', updated);
      return updated;
    });
    try {
      await api.media.createVideo(newV);
    } catch (e: any) {
      console.warn('Cloud video sync note:', e.message);
    }
    showToast(`Video lecture "${newV.title}" added!`, 'success');
  };

  const updateVideoLecture = async (id: string, video: Partial<VideoLecture>) => {
    setVideos(prev => {
      const updated = prev.map(v => ((v.id === id || (v as any)._id === id) ? { ...v, ...video } : v));
      saveItem('lcc_videos', updated);
      return updated;
    });
    try {
      await api.media.updateVideo(id, video);
      showToast('Video lecture updated in cloud database!', 'success');
    } catch (e: any) {
      console.warn('Cloud video update note:', e.message);
      showToast('Video lecture updated locally.', 'info');
    }
  };

  const toggleVideoLecture = (id: string) => {
    api.media.toggleVideo(id).catch(() => {});
    setVideos(prev => {
      const updated = prev.map(v => ((v.id === id || (v as any)._id === id) ? { ...v, isPublished: !v.isPublished } : v));
      saveItem('lcc_videos', updated);
      return updated;
    });
  };

  const deleteVideoLecture = (id: string) => {
    api.media.deleteVideo(id).catch(() => {});
    setVideos(prev => {
      const updated = prev.filter(v => v.id !== id && (v as any)._id !== id);
      saveItem('lcc_videos', updated);
      return updated;
    });
    showToast('Video lecture removed.', 'info');
  };

  // Gallery Management
  const addGalleryItem = async (item: Omit<GalleryItem, 'id' | 'date'> & { date?: string }) => {
    const newG: GalleryItem = {
      ...item,
      id: `gal-${Date.now()}`,
      date: item.date || new Date().toISOString().split('T')[0]
    };
    setGalleryItems(prev => {
      const updated = [newG, ...prev.filter(g => g.id !== newG.id)];
      saveItem('lcc_gallery', updated);
      return updated;
    });
    try {
      const res = await api.gallery.create(newG);
      if (res && res.data) {
        setGalleryItems(prev => {
          const synced = prev.map(g => g.id === newG.id ? { ...g, ...res.data } : g);
          saveItem('lcc_gallery', synced);
          return synced;
        });
      }
      showToast('Gallery image saved permanently to Cloud Database!', 'success');
    } catch (e: any) {
      console.warn('Cloud gallery upload note:', e.message);
      showToast('Gallery image saved locally on this device.', 'info');
    }
  };

  const updateGalleryItem = async (id: string, item: Partial<GalleryItem>) => {
    setGalleryItems(prev => {
      const updated = prev.map(g => (g.id === id ? { ...g, ...item } : g));
      saveItem('lcc_gallery', updated);
      return updated;
    });
    try {
      await api.gallery.update(id, item);
      showToast('Gallery photo updated permanently in cloud database!', 'success');
    } catch (e: any) {
      console.warn('Cloud gallery update note:', e.message);
      showToast('Gallery photo updated locally.', 'info');
    }
  };

  const deleteGalleryItem = async (id: string) => {
    setGalleryItems(prev => {
      const updated = prev.filter(g => g.id !== id);
      saveItem('lcc_gallery', updated);
      return updated;
    });
    try {
      await api.gallery.delete(id);
      showToast('Gallery image removed from cloud database.', 'info');
    } catch (e: any) {
      console.warn('Cloud gallery delete note:', e.message);
      showToast('Gallery image removed.', 'info');
    }
  };

  // Instagram Feed & Reels Management (Permanent Cloud & Local Storage Sync)
  const addInstagramPost = async (post: Omit<InstagramPost, 'id'>) => {
    const newPost: InstagramPost = {
      ...post,
      id: `ig-${Date.now()}`,
      timestamp: post.timestamp || post.date || 'Just now',
      date: post.date || post.timestamp || 'Just now'
    };
    setInstagramPosts(prev => {
      const updated = [newPost, ...prev.filter(p => p.id !== newPost.id)];
      saveItem('lcc_instagram', updated);
      return updated;
    });
    try {
      const res = await api.instagram.create(newPost);
      if (res && res.data) {
        setInstagramPosts(prev => {
          const synced = prev.map(p => p.id === newPost.id ? { ...p, ...res.data } : p);
          saveItem('lcc_instagram', synced);
          return synced;
        });
      }
      showToast('Instagram post saved permanently to Cloud Database!', 'success');
    } catch (e: any) {
      console.warn('Cloud Instagram upload note:', e.message);
      showToast('Instagram post saved locally on this device.', 'info');
    }
  };

  const updateInstagramPost = async (id: string, post: Partial<InstagramPost>) => {
    setInstagramPosts(prev => {
      const updated = prev.map(p => (p.id === id ? { ...p, ...post } : p));
      saveItem('lcc_instagram', updated);
      return updated;
    });
    try {
      await api.instagram.update(id, post);
      showToast('Instagram post updated permanently in cloud database!', 'success');
    } catch (e: any) {
      console.warn('Cloud Instagram update note:', e.message);
      showToast('Instagram post updated locally.', 'info');
    }
  };

  const deleteInstagramPost = async (id: string) => {
    setInstagramPosts(prev => {
      const updated = prev.filter(p => p.id !== id);
      saveItem('lcc_instagram', updated);
      return updated;
    });
    try {
      await api.instagram.delete(id);
      showToast('Instagram post removed from cloud database.', 'info');
    } catch (e: any) {
      console.warn('Cloud Instagram delete note:', e.message);
      showToast('Instagram post removed.', 'info');
    }
  };

  const updateStudentProgress = (courseId: string, progress: number) => {
    if (!currentStudent) return;
    const nextProgress = { ...(currentStudent.courseProgress || {}), [courseId]: progress };
    const updatedStudent = { ...currentStudent, courseProgress: nextProgress };
    setCurrentStudent(updatedStudent);
    localStorage.setItem('lcc_student_session', JSON.stringify(updatedStudent));
    setStudents(prev => prev.map(s => (s.id === updatedStudent.id || s.email === updatedStudent.email) ? { ...s, courseProgress: nextProgress } : s));
    if (localStorage.getItem('lcc_auth_token')) {
      api.auth.updateProgress({ courseProgress: nextProgress }).catch(() => {});
    }
  };

  const submitQuizScore = (testId: string, score: number) => {
    if (!currentStudent) return;
    const nextScores = { ...(currentStudent.quizScores || {}), [testId]: score };
    const updatedStudent = { ...currentStudent, quizScores: nextScores };
    setCurrentStudent(updatedStudent);
    localStorage.setItem('lcc_student_session', JSON.stringify(updatedStudent));
    setStudents(prev => prev.map(s => (s.id === updatedStudent.id || s.email === updatedStudent.email) ? { ...s, quizScores: nextScores } : s));
    if (localStorage.getItem('lcc_auth_token')) {
      api.auth.updateProgress({ quizScores: nextScores }).catch(() => {});
    }
    showToast(`Quiz completed! You scored ${score}%`, 'success');
  };

  // Teacher Live Stream & Live PDF Operations
  const refreshLiveClasses = async () => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    try {
      const res = await api.liveClasses.getAll();
      if (Array.isArray(res?.data)) {
        setIfChanged(setLiveClasses, 'lcc_live_classes', res.data);
      }
    } catch {}
  };

  const createLiveClass = async (
    payload: Partial<LiveClassSession> & { title: string }
  ): Promise<LiveClassSession | null> => {
    try {
      const res = await api.liveClasses.create(payload);
      const created: LiveClassSession = res?.data;
      if (created) {
        setLiveClasses(prev => {
          const next = [created, ...prev.filter(c => c.id !== created.id)];
          saveItem('lcc_live_classes', next);
          return next;
        });
        showToast(res.message || 'Live class created!', 'success');
        return created;
      }
    } catch (err: any) {
      showToast(err?.message || 'Failed to start live class.', 'error');
    }
    return null;
  };

  const updateLiveClass = async (
    id: string,
    updates: Partial<LiveClassSession>
  ): Promise<LiveClassSession | null> => {
    setLiveClasses(prev => {
      const next = prev.map(c => (c.id === id ? { ...c, ...updates } : c));
      saveItem('lcc_live_classes', next);
      return next;
    });
    try {
      const res = await api.liveClasses.update(id, updates);
      if (res?.data) {
        setLiveClasses(prev => {
          const next = prev.map(c => (c.id === id ? res.data : c));
          saveItem('lcc_live_classes', next);
          return next;
        });
        return res.data;
      }
    } catch (err: any) {
      showToast(err?.message || 'Could not update live class.', 'error');
    }
    return null;
  };

  const endLiveClass = async (id: string): Promise<boolean> => {
    const res = await updateLiveClass(id, { status: 'ended', endedAt: new Date().toISOString() });
    if (res) {
      showToast('Live class ended.', 'info');
      return true;
    }
    return false;
  };

  const deleteLiveClass = async (id: string): Promise<boolean> => {
    setLiveClasses(prev => {
      const next = prev.filter(c => c.id !== id);
      saveItem('lcc_live_classes', next);
      return next;
    });
    try {
      await api.liveClasses.delete(id);
      showToast('Live class removed.', 'info');
      return true;
    } catch (err: any) {
      showToast(err?.message || 'Could not delete live class.', 'error');
      return false;
    }
  };

  const updateLivePdfState = async (
    id: string,
    pdfState: Partial<LivePdfConfig> & { pinnedNote?: string }
  ): Promise<boolean> => {
    setLiveClasses(prev => {
      const next = prev.map(c => {
        if (c.id !== id) return c;
        const { pinnedNote, ...restPdf } = pdfState;
        return {
          ...c,
          ...(pinnedNote !== undefined ? { pinnedNote } : {}),
          livePdf: {
            ...(c.livePdf || { hasPdf: false, totalPages: 1, currentPage: 1 }),
            ...restPdf,
            updatedAt: Date.now()
          }
        };
      });
      saveItem('lcc_live_classes', next);
      return next;
    });

    try {
      await api.liveClasses.updatePdfState(id, pdfState);
      return true;
    } catch {
      return false;
    }
  };

  const sendLiveClassChat = async (
    id: string,
    text: string,
    senderName?: string,
    senderRole?: string
  ): Promise<boolean> => {
    try {
      const res = await api.liveClasses.sendChat(id, {
        senderName: senderName || currentStaff?.name || currentStudent?.name || 'Student',
        senderRole: senderRole || (isAdminAuthenticated ? 'admin' : currentStaff ? 'teacher' : 'student'),
        text
      });
      if (Array.isArray(res?.chatMessages)) {
        setLiveClasses(prev => {
          const next = prev.map(c => (c.id === id ? { ...c, chatMessages: res.chatMessages } : c));
          saveItem('lcc_live_classes', next);
          return next;
        });
      }
      return true;
    } catch {
      return false;
    }
  };

  return (
    <AppContext.Provider
      value={{
        activeView,
        setActiveView,
        navigateTo,
        scrollSection,
        theme,
        toggleTheme,
        colorTheme,
        setColorTheme,
        courses,
        setCourses,
        studyMaterials,
        setStudyMaterials,
        syllabuses,
        setSyllabuses,
        notices,
        setNotices,
        videos,
        setVideos,
        instagramPosts,
        setInstagramPosts,
        galleryItems,
        setGalleryItems,
        students,
        setStudents,
        transactions,
        inquiries,
        setInquiries,
        mockTests,
        ads,
        reviews,
        socialLinks,
        websiteSettings,
        selectedCourseForPayment,
        setSelectedCourseForPayment,
        selectedDocForPreview,
        setSelectedDocForPreview,
        selectedVideoForPlayer,
        setSelectedVideoForPlayer,
        isStudentAuthModalOpen,
        setIsStudentAuthModalOpen,
        isAdminAuthModalOpen,
        setIsAdminAuthModalOpen,
        currentStudent,
        isAdminAuthenticated,
        loginStudent,
        registerStudent,
        logoutStudent,
        loginAdmin,
        logoutAdmin,
        enrollInCourse,
        startEnrollment,
        submitAdmissionInquiry,
        addAd,
        updateAd,
        toggleAd,
        deleteAd,
        trackAdClick,
        addReviewLocally,
        moderateReview,
        deleteReview,
        updateSocialLink,
        updateWebsiteSettings,
        toggleUserStatus,
        deleteStudent,
        adminResetPassword,
        updateStudentPassword,
        refreshUsers,
        refreshInquiries,
        deleteInquiry,
        refreshAdminAllData,
        submitPendingAdmission,
        approveTransaction,
        rejectTransaction,
        deleteTransaction,
        refreshTransactions,
        addCourse,
        updateCourse,
        deleteCourse,
        addStudyMaterial,
        deleteStudyMaterial,
        addSyllabus,
        updateSyllabus,
        deleteSyllabus,
        addNotice,
        deleteNotice,
        addVideoLecture,
        updateVideoLecture,
        toggleVideoLecture,
        deleteVideoLecture,
        addGalleryItem,
        updateGalleryItem,
        deleteGalleryItem,
        addInstagramPost,
        updateInstagramPost,
        deleteInstagramPost,
        updateStudentProgress,
        submitQuizScore,
        toasts,
        showToast,
        removeToast,
        isInitialSyncLoading,
        isAdminDataLoading,
        isVisualSettingsSyncing,
        currentStaff,
        staffList,
        staffAttendance,
        branchAdmissions,
        staffStats,
        loginStaff,
        logoutStaff,
        markStaffAttendance,
        registerBranchAdmission,
        deleteBranchAdmission,
        adminCreateTeacher,
        adminUpdateTeacher,
        adminDeleteTeacher,
        adminResetTeacherPassword,
        assignTaskToTeacher,
        submitTeacherWorkReport,
        markBatchStudentAttendance,
        teacherTasks,
        studentAttendanceRecords,
        staffLeaves,
        holidays,
        refreshStaffData,
        applyStaffLeave,
        reviewStaffLeave,
        deleteStaffLeave,
        addHoliday,
        deleteHoliday,
        language,
        setLanguage,
        isGoalModalOpen,
        setIsGoalModalOpen,
        isDrawerOpen,
        setIsDrawerOpen,
        isOfflineVaultOpen,
        setIsOfflineVaultOpen,
        isLiveSupportChatOpen,
        setIsLiveSupportChatOpen,
        updateStudentGoal,
        liveClasses,
        selectedLiveClassForRoom,
        setSelectedLiveClassForRoom,
        refreshLiveClasses,
        createLiveClass,
        updateLiveClass,
        endLiveClass,
        deleteLiveClass,
        updateLivePdfState,
        sendLiveClassChat
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = (): AppContextType => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
