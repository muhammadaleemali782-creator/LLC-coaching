import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { NoticeTicker } from './components/NoticeTicker';
import { Hero } from './components/Hero';
import { WhatWeDoSection } from './components/WhatWeDoSection';
import { MethodologySection } from './components/MethodologySection';
import { GuaranteeSection } from './components/GuaranteeSection';
import { AboutSection } from './components/AboutSection';
import { CourseSection } from './components/CourseSection';
import { PaidBatchesSection } from './components/PaidBatchesSection';
import { StudyMaterialSection } from './components/StudyMaterialSection';
import { SyllabusSection } from './components/SyllabusSection';
import { YouTubeSection } from './components/YouTubeSection';
import { InstagramSection } from './components/InstagramSection';
import { ReviewsSection } from './components/reviews/ReviewsSection';
import { GallerySection } from './components/GallerySection';
import { AppDownloadSection } from './components/AppDownloadSection';
import { AdmissionSection } from './components/AdmissionSection';
import { ContactSection } from './components/ContactSection';
import { FaqSection } from './components/FaqSection';
import { Footer } from './components/Footer';
import { AdBanner } from './components/ads/AdBanner';
import { Bell, Calendar, ArrowLeft } from 'lucide-react';

// Modals & Panels
import { PaymentModal } from './components/modals/PaymentModal';
import { DocPreviewModal } from './components/modals/DocPreviewModal';
import { VideoPlayerModal } from './components/modals/VideoPlayerModal';
import { LiveClassroomModal } from './components/modals/LiveClassroomModal';
import { StudentAuthModal } from './components/modals/StudentAuthModal';
import { AdminAuthModal } from './components/modals/AdminAuthModal';
import { LiveSupportChatModal } from './components/modals/LiveSupportChatModal';
import { StudentDashboard } from './components/student/StudentDashboard';
import { StaffDashboard } from './components/staff/StaffDashboard';
import { AdminPanel } from './components/admin/AdminPanel';
import { StandaloneAdminLogin } from './components/admin/StandaloneAdminLogin';
import { LiveVisualEditor, applyVisualOverrides, DEFAULT_SECTION_ORDER } from './components/admin/LiveVisualEditor';
import { ToastContainer } from './components/Toast';
import { ScreenProtectionGuard } from './components/common/ScreenProtectionGuard';

// Physics Wallah EdTech App Additions
import { MobileAppHome } from './components/mobile/MobileAppHome';
import { MobileAppDrawer } from './components/mobile/MobileAppDrawer';
import { StudentGoalModal } from './components/modals/StudentGoalModal';
import { OfflineVaultModal } from './components/common/OfflineVaultModal';
import { saveOfflineDoc } from './utils/offlineStorage';
import { isNativeAndroidApp } from './utils/platform';

const VIEW_HASH_MAP: Record<string, any> = {
  '#courses': 'courses',
  '#courses-section': 'courses',
  '#batches': 'batches',
  '#batches-section': 'batches',
  '#study-material': 'study-material',
  '#study-material-section': 'study-material',
  '#syllabus': 'syllabus',
  '#syllabus-section': 'syllabus',
  '#videos': 'videos',
  '#videos-section': 'videos',
  '#reviews': 'reviews',
  '#reviews-section': 'reviews',
  '#gallery': 'gallery',
  '#gallery-section': 'gallery',
  '#notices': 'notices',
  '#notices-section': 'notices',
  '#admission': 'admission',
  '#admission-section': 'admission',
  '#contact': 'contact',
  '#contact-section': 'contact',
  '#student-portal': 'student-portal',
  '#staff-portal': 'staff-portal',
  '#admin-panel': 'admin-panel',
  '#admin-portal': 'admin-panel'
};

const resolveViewFromLocation = () => {
  if (typeof window === 'undefined') return null;
  const hash = window.location.hash.toLowerCase();
  if (VIEW_HASH_MAP[hash]) return VIEW_HASH_MAP[hash];
  const path = window.location.pathname.toLowerCase().replace(/\/+$/, '');
  const asHash = path ? `#${path.slice(1)}` : '';
  return VIEW_HASH_MAP[asHash] || null;
};

const MainContent: React.FC = () => {
  const {
    activeView,
    isAdminAuthenticated,
    theme,
    websiteSettings,
    notices,
    galleryItems,
    videos,
    navigateTo,
    isInitialSyncLoading,
    isVisualSettingsSyncing,
    currentStudent,
    currentStaff,
    setIsStudentAuthModalOpen,
    isGoalModalOpen,
    setIsGoalModalOpen,
    isDrawerOpen,
    setIsDrawerOpen,
    isOfflineVaultOpen,
    setIsOfflineVaultOpen,
    setIsLiveSupportChatOpen,
    setSelectedCourseForPayment,
    selectedDocForPreview,
    setSelectedDocForPreview,
    courses
  } = useApp();

  const isAuthenticated = Boolean(currentStudent || currentStaff || isAdminAuthenticated);

  // Expose automation helpers
  React.useEffect(() => {
    (window as any).__lcc_navigate = navigateTo;
    (window as any).__lcc_open_support = () => setIsLiveSupportChatOpen(true);
    (window as any).__lcc_open_payment = (course?: any) => {
      setSelectedCourseForPayment(course !== undefined ? course : courses[0]);
    };
    (window as any).__lcc_close_payment = () => setSelectedCourseForPayment(null);
    (window as any).__lcc_close_doc = () => setSelectedDocForPreview(null);
    (window as any).__lcc_save_doc_offline = (doc?: any) => {
      const target = doc || selectedDocForPreview || (window as any).__lcc_current_selected_doc;
      if (target) {
        saveOfflineDoc({
          id: target.id,
          title: target.title,
          category: target.category,
          targetClass: target.targetClass,
          subject: target.subject,
          fileUrl: target.downloadUrl || '#',
          fileType: target.fileType || 'pdf',
          contentSnippet: target.previewContent
        });
      }
    };
  }, [navigateTo, setIsLiveSupportChatOpen, setSelectedCourseForPayment, setSelectedDocForPreview, selectedDocForPreview, courses]);

  // Sync URL hash / path routes (e.g. #courses, #staff-portal, #admin-portal)
  React.useEffect(() => {
    const syncRoute = () => {
      const targetView = resolveViewFromLocation();
      if (targetView) navigateTo(targetView);
    };
    syncRoute();
    window.addEventListener('hashchange', syncRoute);
    window.addEventListener('popstate', syncRoute);
    return () => {
      window.removeEventListener('hashchange', syncRoute);
      window.removeEventListener('popstate', syncRoute);
    };
  }, []);

  // Only auto-open login wall inside packaged native Android APK; mobile web visitors browse the full website freely like a laptop
  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    if (isNativeAndroidApp() && window.innerWidth < 1024) {
      const targetView = resolveViewFromLocation();
      if (targetView === 'staff-portal' || targetView === 'admin-panel') return;
      const hasStudent = localStorage.getItem('lcc_student_session');
      const hasAdmin = localStorage.getItem('lcc_admin_authenticated') === 'true';
      const hasStaff = localStorage.getItem('lcc_staff_session');

      if (!hasStudent && !hasAdmin && !hasStaff) {
        setIsStudentAuthModalOpen(true);
      }
    }
  }, [setIsStudentAuthModalOpen]);

  // Synchronously apply Visual Editor overrides before paint & persist across React re-renders
  React.useLayoutEffect(() => {
    const overrides = websiteSettings?.visualOverrides;
    if (!overrides || Object.keys(overrides).length === 0) return;

    let rafId = 0;
    let isApplying = false;
    let observer: MutationObserver | null = null;

    const isVisualEditorNode = (n: Node | null): boolean => {
      let cur: Node | null = n;
      while (cur && cur !== rootEl) {
        if (cur instanceof HTMLElement) {
          const id = cur.id;
          if (
            id === 'visual-editor-dock' ||
            id === 'visual-editor-hover-badge' ||
            id === 'visual-editor-modal' ||
            id === 'toast-container'
          ) {
            return true;
          }
        }
        cur = cur.parentNode;
      }
      return false;
    };

    const runApply = () => {
      if (isApplying || document.getElementById('visual-editor-modal')) return;
      isApplying = true;
      try {
        applyVisualOverrides(overrides, { hydrating: isVisualSettingsSyncing });
      } finally {
        observer?.takeRecords();
        isApplying = false;
      }
    };

    const rootEl = document.getElementById('root');
    observer = rootEl
      ? new MutationObserver((mutations) => {
          if (isApplying || document.getElementById('visual-editor-modal')) return;
          if (mutations.every(m => isVisualEditorNode(m.target))) return;
          if (rafId) cancelAnimationFrame(rafId);
          rafId = requestAnimationFrame(runApply);
        })
      : null;

    runApply();
    const timer = setTimeout(runApply, 60);
    const lateTimer = setTimeout(runApply, 250);

    if (rootEl && observer) {
      observer.observe(rootEl, { childList: true, subtree: true });
    }

    return () => {
      clearTimeout(timer);
      clearTimeout(lateTimer);
      if (rafId) cancelAnimationFrame(rafId);
      observer?.disconnect();
    };
  }, [
    websiteSettings,
    activeView,
    courses,
    notices,
    galleryItems,
    videos,
    isAdminAuthenticated,
    isInitialSyncLoading,
    isVisualSettingsSyncing
  ]);

  const [isMobileScreen, setIsMobileScreen] = React.useState(() => {
    return typeof window !== 'undefined' ? window.innerWidth < 1024 : false;
  });

  React.useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 1024;
      setIsMobileScreen(prev => (prev !== mobile ? mobile : prev));
    };
    window.addEventListener('resize', handleResize, { passive: true });
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const sectionMap: Record<string, React.ReactNode> = {
    hero: <Hero key="hero" />,
    about: <div key="about" className="content-visibility-auto"><AboutSection /></div>,
    methodology: <div key="methodology" className="content-visibility-auto"><MethodologySection /></div>,
    ad_top: <div key="ad_top" className="content-visibility-auto"><AdBanner placement="hero_top" /></div>,
    courses: <div key="courses" className="content-visibility-auto"><CourseSection /></div>,
    batches: <div key="batches" className="content-visibility-auto"><PaidBatchesSection /></div>,
    guarantee: <div key="guarantee" className="content-visibility-auto"><GuaranteeSection /></div>,
    what_we_do: <div key="what_we_do" className="content-visibility-auto"><WhatWeDoSection /></div>,
    ad_middle: <div key="ad_middle" className="content-visibility-auto"><AdBanner placement="between_sections" /></div>,
    'study-material': <div key="study-material" className="content-visibility-auto"><StudyMaterialSection /></div>,
    syllabus: <div key="syllabus" className="content-visibility-auto"><SyllabusSection /></div>,
    videos: <div key="videos" className="content-visibility-auto"><YouTubeSection /></div>,
    reviews: <div key="reviews" className="content-visibility-auto"><ReviewsSection /></div>,
    instagram: <div key="instagram" className="content-visibility-auto"><InstagramSection /></div>,
    gallery: <div key="gallery" className="content-visibility-auto"><GallerySection /></div>,
    app_download: <div key="app_download" className="content-visibility-auto"><AppDownloadSection /></div>,
    admission: <div key="admission" className="content-visibility-auto"><AdmissionSection /></div>,
    faq: <div key="faq" className="content-visibility-auto"><FaqSection /></div>,
    contact: <div key="contact" className="content-visibility-auto"><ContactSection /></div>
  };

  const currentSectionOrder = (websiteSettings.sectionOrder && websiteSettings.sectionOrder.length > 0)
    ? websiteSettings.sectionOrder
    : DEFAULT_SECTION_ORDER;

  const isNativeApp = isNativeAndroidApp();
  const showNativeAppShell = isNativeApp && isMobileScreen;

  return (
    <div className={`min-h-screen flex flex-col justify-between transition-colors duration-200 ${
      theme === 'dark' ? 'bg-slate-950 text-slate-100 dark' : 'bg-white text-slate-900'
    }`}>
      <div>
        <Navbar />

        <main className={activeView !== 'admin-panel' ? (showNativeAppShell ? 'pb-20' : 'pb-6 lg:pb-16') : ''}>
          {showNativeAppShell && activeView !== 'home' && activeView !== 'admin-panel' && (
            <div className="sticky top-0 z-40 lg:hidden bg-white/95 backdrop-blur-md border-b border-slate-200 px-3 py-2.5 flex items-center justify-between shadow-xs">
              <button
                type="button"
                onClick={() => navigateTo('home')}
                className="flex items-center gap-1.5 text-xs font-bold text-[#0066FF] bg-blue-50 px-3 py-1.5 rounded-xl border border-blue-100 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to App</span>
              </button>
              <span className="text-xs font-black uppercase tracking-wider text-slate-700">
                {activeView.replace('-', ' ')}
              </span>
            </div>
          )}

          {activeView === 'home' && (
            <>
              {/* Native Android APK Shell shows PW-style App Screen & Sign-In Gate; Mobile & Desktop Browsers load full website directly */}
              {showNativeAppShell ? (
                <div className="w-full max-w-full overflow-x-hidden">
                  {!isAuthenticated ? (
                    <div className="min-h-[82vh] flex flex-col items-center justify-center p-6 text-center bg-gradient-to-b from-[#F0F7FF] to-white">
                      <img src="./logo.jpg" alt="L.C.C. Logo" className="w-16 h-16 rounded-2xl object-cover shadow-md border border-blue-200 mb-4" />
                      <h2 className="text-xl font-black text-slate-900 mb-1">
                        {websiteSettings?.instituteName || 'Learning Coaching Center (L.C.C.)'}
                      </h2>
                      <p className="text-xs text-slate-500 mb-5 max-w-xs">
                        Sign in to access batches, free PDF Study Vault, Mock Tests &amp; Video Lectures.
                      </p>
                      <button
                        type="button"
                        onClick={() => setIsStudentAuthModalOpen(true)}
                        className="px-6 py-3 rounded-2xl bg-[#0066FF] hover:bg-[#0048B3] text-white font-bold text-sm shadow-lg cursor-pointer"
                      >
                        Sign In / Create Account
                      </button>
                      <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
                        <button
                          type="button"
                          onClick={() => setIsLiveSupportChatOpen(true)}
                          className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold cursor-pointer"
                        >
                          🤖 Smart Bot &amp; Query
                        </button>
                        <button
                          type="button"
                          onClick={() => navigateTo('reviews', 'reviews-section')}
                          className="px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold cursor-pointer"
                        >
                          💬 Comments
                        </button>
                        <button
                          type="button"
                          onClick={() => navigateTo('admission', 'admission-section')}
                          className="px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#0066FF] border border-blue-200 text-xs font-bold cursor-pointer"
                        >
                          📩 Send Inquiry
                        </button>
                      </div>
                    </div>
                  ) : (
                    <MobileAppHome
                      onOpenDrawer={() => setIsDrawerOpen(true)}
                      onOpenGoalModal={() => setIsGoalModalOpen(true)}
                      onOpenOfflineVault={() => setIsOfflineVaultOpen(true)}
                    />
                  )}
                </div>
              ) : (
                /* Website View (Responsive across Mobile & Laptop): Grand Educational Institute Web Experience */
                <div className="w-full overflow-x-hidden">
                  {currentSectionOrder.map(secKey => sectionMap[secKey] || null)}
                </div>
              )}
            </>
          )}

          {activeView === 'courses' && (
            <div className="pt-6">
              <CourseSection />
              <AdBanner placement="between_sections" />
              <PaidBatchesSection />
            </div>
          )}

          {activeView === 'study-material' && (
            <div className="pt-6">
              <StudyMaterialSection />
            </div>
          )}

          {activeView === 'syllabus' && (
            <div className="pt-6">
              <SyllabusSection />
            </div>
          )}

          {activeView === 'batches' && (
            <div className="pt-6">
              <PaidBatchesSection />
              <CourseSection />
            </div>
          )}

          {activeView === 'videos' && (
            <div className="pt-6">
              <YouTubeSection />
            </div>
          )}

          {activeView === 'reviews' && (
            <div className="pt-6">
              <ReviewsSection />
            </div>
          )}

          {activeView === 'gallery' && (
            <div className="pt-6">
              <GallerySection />
            </div>
          )}

          {activeView === 'notices' && (
            <div id="notices-section" className="pt-6 max-w-5xl mx-auto px-4 py-8">
              <div className="flex items-center justify-between mb-8 pb-4 border-b border-slate-200">
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-2xl bg-[#0066FF] text-white shadow-md">
                    <Bell className="w-6 h-6" />
                  </div>
                  <div>
                    <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                      Official Notice Board
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-500 font-medium">
                      All notifications, exam schedules and official announcements from L.C.C.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => navigateTo('home')}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to Home</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                {notices && notices.length > 0 ? (
                  notices.map((notice) => (
                    <div
                      key={notice.id}
                      className="p-5 sm:p-6 rounded-2xl border border-slate-200 bg-white shadow-sm hover:shadow-md transition-all space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-black uppercase tracking-wider text-[#0066FF] bg-blue-50 px-2.5 py-1 rounded-md border border-blue-100">
                          {notice.badgeText || 'OFFICIAL NOTICE'}
                        </span>
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          <span>{notice.date}</span>
                        </div>
                      </div>
                      <h3 className="text-base sm:text-lg font-black text-slate-900 leading-snug">
                        {notice.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                        {notice.description}
                      </p>
                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                        <span>Issued by: {websiteSettings?.directorName || 'Aman Singh Gautam'} (Director)</span>
                        <span className="font-semibold text-emerald-600">Active</span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="col-span-2 text-center py-16 text-slate-400 text-sm">
                    No notices available at this moment.
                  </div>
                )}
              </div>
            </div>
          )}

          {activeView === 'admission' && (
            <div className="pt-6">
              <AdmissionSection />
            </div>
          )}

          {activeView === 'contact' && (
            <div className="pt-6">
              <ContactSection />
            </div>
          )}

          {activeView === 'student-portal' && (
            <div className="pt-4 pb-16">
              <StudentDashboard />
            </div>
          )}

          {activeView === 'staff-portal' && (
            <div className="pt-4 pb-16">
              <StaffDashboard />
            </div>
          )}

          {activeView === 'admin-panel' && (
            <AdminPanel />
          )}
        </main>
      </div>

      {activeView !== 'admin-panel' && !showNativeAppShell && (
        <Footer />
      )}

      {/* Global Modals */}
      <PaymentModal />
      <DocPreviewModal />
      <VideoPlayerModal />
      <LiveClassroomModal />
      <div id="student-auth-modal-root" data-visual-editor-ignore="true" className="relative z-[90]">
        <StudentAuthModal />
      </div>
      <div id="admin-auth-modal-root" data-visual-editor-ignore="true" className="relative z-[100]">
        <AdminAuthModal />
      </div>
      <div data-visual-editor-ignore="true">
        <LiveSupportChatModal />
      </div>
      <div data-visual-editor-ignore="true" className="relative z-[110]">
        <ToastContainer />
      </div>
      <ScreenProtectionGuard />

      {/* Mobile EdTech App Drawer & Modals */}
      <MobileAppDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        onOpenGoalModal={() => setIsGoalModalOpen(true)}
        onOpenOfflineVault={() => setIsOfflineVaultOpen(true)}
      />
      <StudentGoalModal
        isOpen={isGoalModalOpen}
        onClose={() => setIsGoalModalOpen(false)}
      />
      <OfflineVaultModal
        isOpen={isOfflineVaultOpen}
        onClose={() => setIsOfflineVaultOpen(false)}
      />

      {/* Admin On-Page Live Visual Editor with Time-Machine Undo/Redo & Reshuffle */}
      {isAdminAuthenticated && activeView !== 'admin-panel' && (
        <LiveVisualEditor />
      )}
    </div>
  );
};

const StaffApp: React.FC = () => (
  <div className="min-h-screen bg-slate-950 text-slate-100">
    <StaffDashboard isStandalone={true} />
    <LiveClassroomModal />
    <ToastContainer />
    <ScreenProtectionGuard />
  </div>
);

const AdminApp: React.FC = () => {
  const { isAdminAuthenticated } = useApp();
  return (
    <div className="min-h-screen bg-slate-900 text-slate-100">
      {isAdminAuthenticated ? (
        <AdminPanel isStandalone={true} />
      ) : (
        <StandaloneAdminLogin />
      )}
      <LiveClassroomModal />
      <ToastContainer />
      <ScreenProtectionGuard />
    </div>
  );
};

const resolveAppMode = (): 'student' | 'staff' | 'admin' => {
  if (typeof window === 'undefined') return 'student';
  const params = new URLSearchParams(window.location.search);
  const m = (params.get('mode') || params.get('app') || '').toLowerCase();
  const h = window.location.hash.toLowerCase();
  const p = window.location.pathname.toLowerCase().replace(/\/+$/, '');
  if (m === 'staff' || h === '#staff' || p === '/staff') return 'staff';
  if (m === 'admin' || h === '#admin' || p === '/admin') return 'admin';
  return 'student';
};

const AppRouter: React.FC = () => {
  const [appMode, setAppMode] = React.useState<'student' | 'staff' | 'admin'>(resolveAppMode);

  React.useEffect(() => {
    const syncMode = () => setAppMode(resolveAppMode());
    window.addEventListener('hashchange', syncMode);
    window.addEventListener('popstate', syncMode);
    return () => {
      window.removeEventListener('hashchange', syncMode);
      window.removeEventListener('popstate', syncMode);
    };
  }, []);

  if (appMode === 'staff') return <StaffApp />;
  if (appMode === 'admin') return <AdminApp />;
  return <MainContent />;
};

export function App() {
  return (
    <AppProvider>
      <AppRouter />
    </AppProvider>
  );
}
export default App;
