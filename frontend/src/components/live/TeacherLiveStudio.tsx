import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Radio,
  Video,
  MonitorUp,
  FileText,
  Upload,
  Plus,
  Trash2,
  Play,
  Square,
  Calendar,
  Eye,
  Send,
  Pin,
  Link2,
  CheckCircle2,
  Clock,
  Users,
  Sparkles,
  ArrowLeft,
  MessageSquare,
  HardDrive,
  RefreshCw
} from 'lucide-react';
import {
  LiveClassSession,
  LivePdfAnnotationStroke,
  LivePdfLaserPointer,
  LiveStreamType,
  MaterialCategory
} from '../../types';
import { LivePdfCanvas } from './LivePdfCanvas';
import { LiveStreamMonitor } from './LiveStreamMonitor';
import { api } from '../../api/client';
import { extractThumbnailFromUrl, extractVideoId } from '../../utils/mediaExtractor';

interface TeacherLiveStudioProps {
  isAdminMode?: boolean;
}

const TARGET_CLASSES = [
  'All Students',
  'Class 1–5',
  'Class 6–8',
  'Class 9',
  'Class 10',
  'Class 11',
  'Class 12',
  'Computer / DCA',
  'Spoken English'
];

const SUBJECT_PRESETS = [
  'Mathematics',
  'Science',
  'Physics',
  'Chemistry',
  'Biology',
  'English',
  'Spoken English',
  'Computer / DCA',
  'Social Science'
];

const MAX_PDF_BYTES = 8 * 1024 * 1024;

export const TeacherLiveStudio: React.FC<TeacherLiveStudioProps> = ({ isAdminMode = false }) => {
  const {
    currentStaff,
    isAdminAuthenticated,
    websiteSettings,
    studyMaterials,
    liveClasses,
    refreshLiveClasses,
    createLiveClass,
    updateLiveClass,
    endLiveClass,
    deleteLiveClass,
    updateLivePdfState,
    addStudyMaterial,
    addVideoLecture,
    setSelectedLiveClassForRoom,
    showToast
  } = useApp();

  const teacherId = isAdminMode ? 'usr-admin' : currentStaff?.id || 'staff-faculty';
  const teacherName = isAdminMode
    ? `Director ${websiteSettings?.directorName || 'Aman Singh Gautam'}`
    : currentStaff?.name || 'LCC Faculty';
  const teacherBranch = isAdminMode
    ? 'Palahipatti Main Campus (Sindhora Rd)'
    : currentStaff?.branch || 'Palahipatti Main Campus (Sindhora Rd)';

  const [studioSubTab, setStudioSubTab] = useState<'create' | 'studio' | 'share-pdf' | 'history'>('create');
  const [activeStudioId, setActiveStudioId] = useState<string | null>(null);

  // Create Live Stream + Live PDF Form State
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('Mathematics');
  const [targetClass, setTargetClass] = useState('Class 10');
  const [streamType, setStreamType] = useState<LiveStreamType>('youtube');
  const [streamUrl, setStreamUrl] = useState('');
  const [pinnedNote, setPinnedNote] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [isSubmittingLive, setIsSubmittingLive] = useState(false);

  // Attached Live PDF Config in Creation Form
  const [pdfMode, setPdfMode] = useState<'none' | 'upload' | 'library' | 'url'>('upload');
  const [pdfTitle, setPdfTitle] = useState('');
  const [pdfUrl, setPdfUrl] = useState('');
  const [selectedLibraryPdfId, setSelectedLibraryPdfId] = useState('');
  const [allowDownload, setAllowDownload] = useState(true);
  const [publishPdfToLibrary, setPublishPdfToLibrary] = useState(true);

  // Quick Standalone PDF Share Tab State
  const [quickPdfTitle, setQuickPdfTitle] = useState('');
  const [quickPdfSubject, setQuickPdfSubject] = useState('Mathematics');
  const [quickPdfClass, setQuickPdfClass] = useState('Class 10');
  const [quickPdfCategory, setQuickPdfCategory] = useState<MaterialCategory>('pdf_notes');
  const [quickPdfUrl, setQuickPdfUrl] = useState('');
  const [quickPdfPages, setQuickPdfPages] = useState(10);
  const [quickPdfSummary, setQuickPdfSummary] = useState('Teacher shared classroom notes & solved examples.');

  // Active Studio Controls State
  const [studioChatInput, setStudioChatInput] = useState('');
  const [studioBoardNote, setStudioBoardNote] = useState('');
  const [studioSwapPdfUrl, setStudioSwapPdfUrl] = useState('');
  const [studioSwapPdfTitle, setStudioSwapPdfTitle] = useState('');
  const [showSwapPdfBar, setShowSwapPdfBar] = useState(false);
  const [studioChatPollData, setStudioChatPollData] = useState<any[]>([]);

  const myOrAllClasses = (liveClasses || []).filter(c =>
    isAdminMode || isAdminAuthenticated
      ? true
      : c.teacherId === teacherId || c.teacherName === teacherName || c.status === 'live'
  );

  const activeStudioClass = (liveClasses || []).find(c => c.id === activeStudioId) || null;

  useEffect(() => {
    if (!activeStudioId) {
      const currentlyLive = myOrAllClasses.find(c => c.status === 'live' && (isAdminMode || c.teacherId === teacherId));
      if (currentlyLive) {
        setActiveStudioId(currentlyLive.id);
        setStudioBoardNote(currentlyLive.pinnedNote || '');
        setStudioChatPollData(currentlyLive.chatMessages || []);
      }
    }
  }, [liveClasses.length]);

  useEffect(() => {
    if (activeStudioClass) {
      setStudioBoardNote(activeStudioClass.pinnedNote || '');
      setStudioChatPollData(activeStudioClass.chatMessages || []);
    }
  }, [activeStudioClass?.id]);

  useEffect(() => {
    if (studioSubTab !== 'studio' || !activeStudioClass || activeStudioClass.status === 'ended') return;
    const interval = window.setInterval(async () => {
      try {
        const res = await api.liveClasses.getOne(activeStudioClass.id, true);
        if (res?.data?.chatMessages) {
          setStudioChatPollData(res.data.chatMessages);
        }
      } catch {}
    }, 2500);
    return () => window.clearInterval(interval);
  }, [studioSubTab, activeStudioClass?.id, activeStudioClass?.status]);

  const handleReadPdfFile = (file: File | undefined, onLoaded: (dataUrl: string, cleanName: string) => void) => {
    if (!file) return;
    if (file.size > MAX_PDF_BYTES) {
      showToast('PDF file exceeds 8 MB. Please compress it or paste a Google Drive PDF link.', 'warning');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const cleanName = file.name.replace(/\.[^/.]+$/, '');
      onLoaded(String(reader.result || ''), cleanName);
      showToast(`PDF "${file.name}" attached!`, 'success');
    };
    reader.readAsDataURL(file);
  };

  const resolveSelectedPdfConfig = () => {
    if (pdfMode === 'none') {
      return { hasPdf: false, title: '', pdfUrl: '', totalPages: 1, currentPage: 1, allowDownload };
    }
    if (pdfMode === 'library') {
      const chosen = studyMaterials.find(m => m.id === selectedLibraryPdfId);
      if (!chosen) return { hasPdf: false, title: '', pdfUrl: '', totalPages: 1, currentPage: 1, allowDownload };
      return {
        hasPdf: true,
        materialId: chosen.id,
        title: chosen.title,
        pdfUrl: chosen.googleDriveUrl || chosen.downloadUrl || './assets/sample_notes.pdf',
        totalPages: Math.max(1, chosen.pages || 1),
        currentPage: 1,
        allowDownload
      };
    }
    const cleanUrl = pdfUrl.trim();
    if (!cleanUrl && !pdfTitle.trim()) {
      return { hasPdf: false, title: '', pdfUrl: '', totalPages: 1, currentPage: 1, allowDownload };
    }
    return {
      hasPdf: true,
      title: pdfTitle.trim() || `${title || subject} Live Notes`,
      pdfUrl: cleanUrl,
      totalPages: 1,
      currentPage: 1,
      allowDownload,
      publishedToVault: publishPdfToLibrary
    };
  };

  const handleCreateSession = async (targetStatus: 'live' | 'scheduled') => {
    if (!title.trim()) {
      showToast('Please enter a Live Class title.', 'warning');
      return;
    }
    if (streamType === 'youtube' && !streamUrl.trim()) {
      showToast('Please paste your YouTube Live link (or switch to Live PDF / Camera mode).', 'warning');
      return;
    }
    if (streamType === 'meet' && !streamUrl.trim()) {
      showToast('Please paste a Google Meet or Zoom link.', 'warning');
      return;
    }

    setIsSubmittingLive(true);
    const livePdfCfg = resolveSelectedPdfConfig();

    const created = await createLiveClass({
      title: title.trim(),
      subject: subject.trim() || 'General',
      targetClass,
      branch: teacherBranch,
      teacherId,
      teacherName,
      status: targetStatus,
      streamType,
      streamUrl: streamUrl.trim(),
      pinnedNote: pinnedNote.trim(),
      scheduledAt: targetStatus === 'scheduled' ? scheduledAt : '',
      livePdf: {
        ...livePdfCfg,
        annotations: [],
        laserPointer: null
      }
    });

    if (created && livePdfCfg.hasPdf && publishPdfToLibrary && pdfMode !== 'library' && livePdfCfg.pdfUrl) {
      const isDrive = livePdfCfg.pdfUrl.includes('drive.google.com') || livePdfCfg.pdfUrl.includes('docs.google.com');
      addStudyMaterial({
        title: livePdfCfg.title || title.trim(),
        category: 'pdf_notes',
        targetClass,
        subject: subject.trim() || 'General',
        chapter: `Live Class (${new Date().toISOString().split('T')[0]})`,
        pages: livePdfCfg.totalPages || 5,
        downloadUrl: livePdfCfg.pdfUrl,
        googleDriveUrl: isDrive ? livePdfCfg.pdfUrl : '',
        isGoogleDrive: isDrive,
        isPremium: false,
        fileType: 'pdf',
        previewContent: `Live Class PDF shared by ${teacherName} for ${title.trim()}.`,
        uploadedBy: teacherName,
        uploadedById: teacherId
      });
    }

    setIsSubmittingLive(false);

    if (created) {
      setActiveStudioId(created.id);
      setStudioBoardNote(created.pinnedNote || '');
      setStudioChatPollData(created.chatMessages || []);
      setTitle('');
      setPinnedNote('');
      setStudioSubTab(targetStatus === 'live' ? 'studio' : 'history');
    }
  };

  const handleQuickSharePdf = (launchLiveToo: boolean) => {
    if (!quickPdfTitle.trim() || !quickPdfUrl.trim()) {
      showToast('Please provide a PDF title and upload a file or paste a PDF link.', 'warning');
      return;
    }
    const isDrive = quickPdfUrl.includes('drive.google.com') || quickPdfUrl.includes('docs.google.com');
    addStudyMaterial({
      title: quickPdfTitle.trim(),
      category: quickPdfCategory,
      targetClass: quickPdfClass,
      subject: quickPdfSubject.trim() || 'General',
      chapter: `Shared by ${teacherName}`,
      pages: Number(quickPdfPages) || 5,
      downloadUrl: quickPdfUrl.trim(),
      googleDriveUrl: isDrive ? quickPdfUrl.trim() : '',
      isGoogleDrive: isDrive,
      isPremium: false,
      fileType: 'pdf',
      previewContent: quickPdfSummary.trim() || `Verified notes uploaded by ${teacherName}.`,
      uploadedBy: teacherName,
      uploadedById: teacherId
    });

    if (launchLiveToo) {
      createLiveClass({
        title: `${quickPdfTitle.trim()} — Live PDF Session`,
        subject: quickPdfSubject.trim() || 'General',
        targetClass: quickPdfClass,
        branch: teacherBranch,
        teacherId,
        teacherName,
        status: 'live',
        streamType: 'pdf_only',
        streamUrl: '',
        livePdf: {
          hasPdf: true,
          title: quickPdfTitle.trim(),
          pdfUrl: quickPdfUrl.trim(),
          totalPages: Number(quickPdfPages) || 5,
          currentPage: 1,
          allowDownload: true,
          publishedToVault: true,
          annotations: [],
          laserPointer: null
        }
      }).then(session => {
        if (session) {
          setActiveStudioId(session.id);
          setStudioSubTab('studio');
        }
      });
    }

    setQuickPdfTitle('');
    setQuickPdfUrl('');
  };

  const handleStudioSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStudioClass || !studioChatInput.trim()) return;
    const text = studioChatInput.trim();
    setStudioChatInput('');
    try {
      const res = await api.liveClasses.sendChat(activeStudioClass.id, {
        senderName: teacherName,
        senderRole: isAdminMode ? 'admin' : 'teacher',
        text
      });
      if (Array.isArray(res?.chatMessages)) {
        setStudioChatPollData(res.chatMessages);
      }
    } catch {
      showToast('Failed to send message.', 'error');
    }
  };

  const handleSwapStudioPdf = async () => {
    if (!activeStudioClass || (!studioSwapPdfUrl.trim() && !studioSwapPdfTitle.trim())) {
      showToast('Select or upload a PDF first.', 'warning');
      return;
    }
    await updateLivePdfState(activeStudioClass.id, {
      hasPdf: true,
      pdfUrl: studioSwapPdfUrl.trim(),
      title: studioSwapPdfTitle.trim() || 'Live Class Notes',
      currentPage: 1,
      annotations: []
    });
    setShowSwapPdfBar(false);
    showToast('Live PDF updated for all watching students!', 'success');
  };

  const handlePublishReplayVideo = async (cls: LiveClassSession) => {
    if (!cls.streamUrl || (cls.streamType !== 'youtube' && cls.streamType !== 'direct_url')) {
      showToast('Only YouTube or Direct Video URL streams can be saved as video replays.', 'info');
      return;
    }
    const platform = cls.streamType === 'youtube' ? 'youtube' : 'other';
    const videoId = cls.streamType === 'youtube' ? extractVideoId(cls.streamUrl, 'youtube') : cls.id;
    const thumbnail = extractThumbnailFromUrl(cls.streamUrl, platform);
    addVideoLecture({
      title: `${cls.title} (Recorded Live)`,
      youtubeUrl: cls.streamUrl,
      videoUrl: cls.streamUrl,
      platform,
      videoId,
      youtubeId: videoId,
      thumbnail,
      duration: 'LIVE REPLAY',
      subject: cls.subject,
      targetClass: cls.targetClass,
      playlistName: 'Live Class Replays',
      instructor: cls.teacherName,
      isPublished: true,
      isFeatured: true
    });
  };

  const liveCount = myOrAllClasses.filter(c => c.status === 'live').length;

  return (
    <div className="space-y-6">
      {/* Studio Top Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center shrink-0">
            <Radio className={`w-6 h-6 ${liveCount > 0 ? 'animate-pulse' : ''}`} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg sm:text-xl font-black text-white">Teacher Live Stream &amp; Live PDF Desk</h2>
              {liveCount > 0 && (
                <span className="px-2.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                  {liveCount} Live Now
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Go live with Camera/Screen, YouTube Live, or Meet — and control Live PDF pages, laser pointer &amp; annotations in real time.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => refreshLiveClasses()}
          className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer self-start md:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Sync Sessions</span>
        </button>
      </div>

      {/* Studio Sub-Navigation */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          id="btn-tab-create-live"
          onClick={() => setStudioSubTab('create')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
            studioSubTab === 'create'
              ? 'bg-[#0066FF] text-white shadow-md'
              : 'bg-slate-900 text-slate-300 border border-slate-800 hover:bg-slate-800'
          }`}
        >
          <Plus className="w-4 h-4" />
          <span>New Live Class + PDF</span>
        </button>

        {activeStudioClass && (
          <button
            type="button"
            id="btn-tab-active-studio"
            onClick={() => setStudioSubTab('studio')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
              studioSubTab === 'studio'
                ? 'bg-rose-600 text-white shadow-md'
                : 'bg-rose-950/50 text-rose-300 border border-rose-800/60 hover:bg-rose-900/50'
            }`}
          >
            <Radio className={`w-4 h-4 ${activeStudioClass.status === 'live' ? 'animate-pulse' : ''}`} />
            <span>Active Studio: {activeStudioClass.title.slice(0, 22)}{activeStudioClass.title.length > 22 ? '...' : ''}</span>
          </button>
        )}

        <button
          type="button"
          id="btn-tab-share-pdf"
          onClick={() => setStudioSubTab('share-pdf')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
            studioSubTab === 'share-pdf'
              ? 'bg-emerald-600 text-white shadow-md'
              : 'bg-slate-900 text-slate-300 border border-slate-800 hover:bg-slate-800'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Share Notes PDF</span>
        </button>

        <button
          type="button"
          id="btn-tab-live-history"
          onClick={() => setStudioSubTab('history')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
            studioSubTab === 'history'
              ? 'bg-[#0066FF] text-white shadow-md'
              : 'bg-slate-900 text-slate-300 border border-slate-800 hover:bg-slate-800'
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span>All Sessions ({myOrAllClasses.length})</span>
        </button>
      </div>

      {/* SUBTAB 1: CREATE / GO LIVE FORM */}
      {studioSubTab === 'create' && (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                Live Class Title *
              </label>
              <input
                id="input-live-class-title"
                type="text"
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="e.g. Class 10 Science — Electricity & Ohm's Law Live"
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                Target Class / Batch
              </label>
              <select
                id="select-live-target-class"
                value={targetClass}
                onChange={e => setTargetClass(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
              >
                {TARGET_CLASSES.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                Subject
              </label>
              <input
                id="input-live-subject"
                type="text"
                list="lcc-subject-presets"
                value={subject}
                onChange={e => setSubject(e.target.value)}
                placeholder="e.g. Physics, Mathematics, Spoken English"
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
              />
              <datalist id="lcc-subject-presets">
                {SUBJECT_PRESETS.map(s => <option key={s} value={s} />)}
              </datalist>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                Pinned Board Notice for Students (Optional)
              </label>
              <input
                type="text"
                value={pinnedNote}
                onChange={e => setPinnedNote(e.target.value)}
                placeholder="e.g. Keep notebook ready! Today we will solve PYQs from Page 1-4."
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* Live Stream Source Selection */}
          <div className="space-y-3 pt-2 border-t border-slate-800">
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider">
              1. Choose Live Stream Source
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {[
                { id: 'youtube' as LiveStreamType, label: 'YouTube Live', desc: 'Best for Web & APK', icon: Video },
                { id: 'webrtc' as LiveStreamType, label: 'Camera / Screen', desc: 'Direct Browser Live', icon: MonitorUp },
                { id: 'meet' as LiveStreamType, label: 'Meet / Zoom', desc: 'Interactive Video Call', icon: Users },
                { id: 'pdf_only' as LiveStreamType, label: 'Live PDF Only', desc: 'Synced Slides + Chat', icon: FileText },
                { id: 'direct_url' as LiveStreamType, label: 'Direct Stream', desc: 'MP4 / HLS / Embed', icon: Link2 }
              ].map(opt => {
                const Icon = opt.icon;
                const active = streamType === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-stream-type={opt.id}
                    onClick={() => setStreamType(opt.id)}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'bg-blue-950/60 border-blue-500 text-white shadow-md'
                        : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    <Icon className={`w-4 h-4 mb-1.5 ${active ? 'text-blue-400' : 'text-slate-500'}`} />
                    <p className="text-xs font-black leading-tight">{opt.label}</p>
                    <p className="text-[10px] opacity-75 mt-0.5">{opt.desc}</p>
                  </button>
                );
              })}
            </div>

            {(streamType === 'youtube' || streamType === 'meet' || streamType === 'direct_url') && (
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  {streamType === 'youtube'
                    ? 'YouTube Live / Video URL *'
                    : streamType === 'meet'
                    ? 'Google Meet / Zoom / Jitsi Room URL *'
                    : 'Direct Video / Stream Embed URL (.mp4 / .m3u8 / iframe) *'}
                </label>
                <input
                  id="input-live-stream-url"
                  type="text"
                  value={streamUrl}
                  onChange={e => setStreamUrl(e.target.value)}
                  placeholder={
                    streamType === 'youtube'
                      ? 'https://www.youtube.com/live/... or https://youtu.be/...'
                      : streamType === 'meet'
                      ? 'https://meet.google.com/xxx-xxxx-xxx'
                      : 'https://example.com/stream.mp4'
                  }
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>
            )}

            {streamType === 'webrtc' && (
              <div className="p-3.5 rounded-2xl bg-blue-950/30 border border-blue-800/50 text-xs text-blue-200">
                Once you click <strong>Go Live Now</strong>, your Studio opens with <strong>Camera &amp; Mic</strong> and <strong>Screen Share</strong> controls ready to broadcast live!
              </div>
            )}
          </div>

          {/* Live PDF Attachment Section */}
          <div className="space-y-3 pt-4 border-t border-slate-800">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <label className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-amber-400" />
                <span>2. Attach Live PDF (Synced Slide + Pen + Laser Pointer)</span>
              </label>

              <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800 text-[11px] font-bold">
                {[
                  { id: 'upload', label: 'Upload PDF' },
                  { id: 'library', label: 'From Library' },
                  { id: 'url', label: 'Drive / PDF Link' },
                  { id: 'none', label: 'No PDF' }
                ].map(m => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPdfMode(m.id as any)}
                    className={`px-2.5 py-1 rounded-lg cursor-pointer transition-colors ${
                      pdfMode === m.id ? 'bg-[#0066FF] text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {pdfMode === 'upload' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-slate-950/60 p-4 rounded-2xl border border-slate-800">
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">Live PDF Title</label>
                  <input
                    id="input-live-pdf-title"
                    type="text"
                    value={pdfTitle}
                    onChange={e => setPdfTitle(e.target.value)}
                    placeholder="e.g. Electricity Chapter Notes.pdf"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">Choose PDF File (Max 8 MB)</label>
                  <input
                    id="input-live-pdf-file"
                    type="file"
                    accept="application/pdf"
                    onChange={e =>
                      handleReadPdfFile(e.target.files?.[0], (dataUrl, cleanName) => {
                        setPdfUrl(dataUrl);
                        if (!pdfTitle.trim()) setPdfTitle(cleanName);
                      })
                    }
                    className="w-full px-3 py-1.5 bg-slate-800 border border-slate-700 rounded-xl text-xs text-slate-300 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[11px] file:font-bold file:bg-[#0066FF] file:text-white cursor-pointer"
                  />
                  {pdfUrl && pdfUrl.startsWith('data:') && (
                    <span className="text-[10px] text-emerald-400 font-bold mt-1 block">
                      PDF Ready ({Math.round((pdfUrl.length * 0.75) / 1024)} KB)
                    </span>
                  )}
                </div>
              </div>
            )}

            {pdfMode === 'library' && (
              <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800">
                <label className="block text-[11px] font-bold text-slate-300 mb-1">Select Existing Coaching PDF</label>
                <select
                  value={selectedLibraryPdfId}
                  onChange={e => setSelectedLibraryPdfId(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="">-- Choose a PDF Document --</option>
                  {studyMaterials.map(m => (
                    <option key={m.id} value={m.id}>
                      {m.title} ({m.targetClass} • {m.subject})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {pdfMode === 'url' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-slate-950/60 p-4 rounded-2xl border border-slate-800">
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">Live PDF Title</label>
                  <input
                    type="text"
                    value={pdfTitle}
                    onChange={e => setPdfTitle(e.target.value)}
                    placeholder="e.g. Board Exam Formula Sheet"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">Google Drive / Direct PDF URL</label>
                  <input
                    id="input-live-pdf-url"
                    type="text"
                    value={pdfUrl}
                    onChange={e => setPdfUrl(e.target.value)}
                    placeholder="https://drive.google.com/file/d/... or https://.../notes.pdf"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>
            )}

            {pdfMode !== 'none' && (
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300 pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={allowDownload}
                    onChange={e => setAllowDownload(e.target.checked)}
                    className="rounded border-slate-600"
                  />
                  <span>Allow students to download / save Live PDF offline</span>
                </label>

                {pdfMode !== 'library' && (
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={publishPdfToLibrary}
                      onChange={e => setPublishPdfToLibrary(e.target.checked)}
                      className="rounded border-slate-600"
                    />
                    <span>Also publish PDF to Student Notes Library</span>
                  </label>
                )}
              </div>
            )}
          </div>

          {/* Launch Controls */}
          <div className="pt-4 border-t border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <label className="text-xs text-slate-400 font-semibold whitespace-nowrap">Schedule (Optional):</label>
              <input
                type="datetime-local"
                value={scheduledAt}
                onChange={e => setScheduledAt(e.target.value)}
                className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="flex items-center gap-3">
              {scheduledAt && (
                <button
                  type="button"
                  disabled={isSubmittingLive}
                  onClick={() => handleCreateSession('scheduled')}
                  className="px-4 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs uppercase tracking-wider flex items-center gap-2 cursor-pointer"
                >
                  <Calendar className="w-4 h-4" />
                  <span>Schedule Class</span>
                </button>
              )}

              <button
                type="button"
                id="btn-start-live-class"
                disabled={isSubmittingLive}
                onClick={() => handleCreateSession('live')}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-black text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-rose-600/25 cursor-pointer"
              >
                <Radio className="w-4 h-4 animate-pulse" />
                <span>{isSubmittingLive ? 'Starting Live Class...' : 'Go Live Now'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 2: ACTIVE LIVE STUDIO CONTROLLER */}
      {studioSubTab === 'studio' && activeStudioClass && (
        <div className="space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setStudioSubTab('history')}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer shrink-0"
                title="Back to All Sessions"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                      activeStudioClass.status === 'live'
                        ? 'bg-rose-600 text-white'
                        : activeStudioClass.status === 'scheduled'
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-700 text-slate-200'
                    }`}
                  >
                    {activeStudioClass.status === 'live' ? 'LIVE' : activeStudioClass.status}
                  </span>
                  <h3 className="text-sm sm:text-base font-black text-white truncate">{activeStudioClass.title}</h3>
                </div>
                <p className="text-[11px] text-slate-400">
                  {activeStudioClass.subject} • {activeStudioClass.targetClass} • Stream: <strong className="text-blue-400 uppercase">{activeStudioClass.streamType}</strong>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowSwapPdfBar(!showSwapPdfBar)}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer border border-slate-700"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>{activeStudioClass.livePdf?.hasPdf ? 'Change Live PDF' : 'Attach Live PDF'}</span>
              </button>

              <button
                type="button"
                id="btn-open-student-preview"
                onClick={() => setSelectedLiveClassForRoom(activeStudioClass)}
                className="px-3 py-2 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/40 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Student Preview</span>
              </button>

              {activeStudioClass.status !== 'live' ? (
                <button
                  type="button"
                  onClick={() => updateLiveClass(activeStudioClass.id, { status: 'live' })}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black uppercase flex items-center gap-1.5 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Go Live</span>
                </button>
              ) : (
                <button
                  type="button"
                  id="btn-end-live-class"
                  onClick={() => endLiveClass(activeStudioClass.id)}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black uppercase flex items-center gap-1.5 cursor-pointer"
                >
                  <Square className="w-3.5 h-3.5" />
                  <span>End Live Class</span>
                </button>
              )}
            </div>
          </div>

          {showSwapPdfBar && (
            <div className="bg-slate-900 border border-amber-500/40 rounded-2xl p-4 grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
              <div>
                <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1">PDF Title</label>
                <input
                  type="text"
                  value={studioSwapPdfTitle}
                  onChange={e => setStudioSwapPdfTitle(e.target.value)}
                  placeholder="Chapter PDF title..."
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1">Upload New PDF (max 8 MB)</label>
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={e =>
                    handleReadPdfFile(e.target.files?.[0], (dataUrl, cleanName) => {
                      setStudioSwapPdfUrl(dataUrl);
                      if (!studioSwapPdfTitle.trim()) setStudioSwapPdfTitle(cleanName);
                    })
                  }
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-2 py-1.5 text-xs text-slate-300"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1">Or Drive / PDF URL</label>
                <input
                  type="text"
                  value={studioSwapPdfUrl.startsWith('data:') ? '' : studioSwapPdfUrl}
                  onChange={e => setStudioSwapPdfUrl(e.target.value)}
                  placeholder="Paste Drive or PDF URL..."
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
              <button
                type="button"
                onClick={handleSwapStudioPdf}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs uppercase cursor-pointer"
              >
                Push Live PDF Now
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-8 min-h-[560px] flex flex-col">
              <LivePdfCanvas
                pdfUrl={activeStudioClass.livePdf?.pdfUrl || ''}
                title={activeStudioClass.livePdf?.title || activeStudioClass.title}
                subtitle={`${activeStudioClass.subject} • ${activeStudioClass.targetClass}`}
                totalPages={activeStudioClass.livePdf?.totalPages || 1}
                currentPage={activeStudioClass.livePdf?.currentPage || 1}
                annotations={activeStudioClass.livePdf?.annotations || []}
                laserPointer={activeStudioClass.livePdf?.laserPointer || null}
                isPresenter={true}
                onPageChange={(nextPage: number) => {
                  updateLivePdfState(activeStudioClass.id, { currentPage: nextPage });
                }}
                onTotalPagesDetected={(total: number) => {
                  updateLivePdfState(activeStudioClass.id, { totalPages: total });
                }}
                onAnnotationsChange={(nextAnnotations: LivePdfAnnotationStroke[]) => {
                  updateLivePdfState(activeStudioClass.id, { annotations: nextAnnotations });
                }}
                onLaserMove={(pointer: LivePdfLaserPointer | null) => {
                  updateLivePdfState(activeStudioClass.id, { laserPointer: pointer });
                }}
              />
            </div>

            <div className="lg:col-span-4 space-y-4 flex flex-col">
              <LiveStreamMonitor session={activeStudioClass} onToast={showToast} />

              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2">
                <label className="text-[11px] font-black text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Pin className="w-3.5 h-3.5" />
                  <span>Pinned Live Board Note</span>
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={studioBoardNote}
                    onChange={e => setStudioBoardNote(e.target.value)}
                    placeholder="Write live instructions for students..."
                    className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      await updateLivePdfState(activeStudioClass.id, { pinnedNote: studioBoardNote });
                      showToast('Board note updated for all students!', 'success');
                    }}
                    className="px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black cursor-pointer"
                  >
                    Pin
                  </button>
                </div>
              </div>

              <div className="flex-1 min-h-[260px] max-h-[380px] bg-slate-900 border border-slate-800 rounded-2xl flex flex-col overflow-hidden">
                <div className="px-3.5 py-2.5 border-b border-slate-800 flex items-center justify-between text-xs">
                  <span className="font-black text-white flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Student Doubts ({studioChatPollData.length})</span>
                  </span>
                  <span className="text-[10px] text-emerald-400 font-bold">Auto-syncing</span>
                </div>

                <div className="flex-1 overflow-y-auto p-3 space-y-2 text-xs">
                  {studioChatPollData.length === 0 ? (
                    <p className="text-center text-slate-500 py-8 text-[11px]">
                      Student doubts &amp; comments from the Live Classroom will appear here in real time.
                    </p>
                  ) : (
                    studioChatPollData.map(m => (
                      <div key={m.id} className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800">
                        <span className="text-[10px] font-black text-blue-400 block">{m.senderName}</span>
                        <p className="text-slate-200 mt-0.5">{m.text}</p>
                      </div>
                    ))
                  )}
                </div>

                <form onSubmit={handleStudioSendChat} className="p-2.5 border-t border-slate-800 flex items-center gap-2">
                  <input
                    type="text"
                    value={studioChatInput}
                    onChange={e => setStudioChatInput(e.target.value)}
                    placeholder="Reply to students..."
                    className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                  <button
                    type="submit"
                    className="px-3 py-2 rounded-xl bg-[#0066FF] hover:bg-blue-600 text-white text-xs font-bold cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 3: QUICK SHARE NOTES PDF */}
      {studioSubTab === 'share-pdf' && (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-white">Teacher Notes PDF Uploader</h3>
              <p className="text-xs text-slate-400">
                Upload PDF notes, worksheets, or Google Drive links directly for your students — or launch them straight into a Live PDF class.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">PDF Title *</label>
              <input
                id="input-teacher-quick-pdf-title"
                type="text"
                value={quickPdfTitle}
                onChange={e => setQuickPdfTitle(e.target.value)}
                placeholder="e.g. Trigonometry Formula Sheet"
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Target Class *</label>
              <select
                value={quickPdfClass}
                onChange={e => setQuickPdfClass(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white"
              >
                {TARGET_CLASSES.filter(c => c !== 'All Students').map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
                <option value="All Students">All Students</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Subject *</label>
              <input
                type="text"
                value={quickPdfSubject}
                onChange={e => setQuickPdfSubject(e.target.value)}
                placeholder="e.g. Mathematics"
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Category</label>
              <select
                value={quickPdfCategory}
                onChange={e => setQuickPdfCategory(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white"
              >
                <option value="pdf_notes">PDF Notes</option>
                <option value="formulas">Formula Books</option>
                <option value="cheat_sheets">Cheat Sheets</option>
                <option value="worksheets">Worksheets</option>
                <option value="pyq">Past Papers (PYQ)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Upload PDF File (max 8 MB)</label>
              <input
                id="input-teacher-quick-pdf-file"
                type="file"
                accept="application/pdf"
                onChange={e =>
                  handleReadPdfFile(e.target.files?.[0], (dataUrl, cleanName) => {
                    setQuickPdfUrl(dataUrl);
                    if (!quickPdfTitle.trim()) setQuickPdfTitle(cleanName);
                  })
                }
                className="w-full px-3 py-1.5 bg-slate-800 border border-slate-700 rounded-xl text-xs text-slate-300 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[11px] file:font-bold file:bg-[#0066FF] file:text-white cursor-pointer"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Or Paste Drive / PDF URL</label>
              <input
                type="text"
                value={quickPdfUrl.startsWith('data:') ? '' : quickPdfUrl}
                onChange={e => setQuickPdfUrl(e.target.value)}
                placeholder="https://drive.google.com/file/d/..."
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Estimated Pages</label>
              <input
                type="number"
                min={1}
                value={quickPdfPages}
                onChange={e => setQuickPdfPages(Number(e.target.value) || 1)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-300 mb-1">Brief Description</label>
              <input
                type="text"
                value={quickPdfSummary}
                onChange={e => setQuickPdfSummary(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-slate-800">
            <button
              type="button"
              id="btn-teacher-publish-pdf"
              onClick={() => handleQuickSharePdf(false)}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black uppercase tracking-wider flex items-center gap-2 cursor-pointer"
            >
              <HardDrive className="w-4 h-4" />
              <span>Publish PDF to Student Library</span>
            </button>

            <button
              type="button"
              id="btn-teacher-publish-and-live"
              onClick={() => handleQuickSharePdf(true)}
              className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black uppercase tracking-wider flex items-center gap-2 cursor-pointer"
            >
              <Radio className="w-4 h-4" />
              <span>Publish &amp; Open Live PDF Class</span>
            </button>
          </div>
        </div>
      )}

      {/* SUBTAB 4: ALL LIVE & SCHEDULED SESSIONS */}
      {studioSubTab === 'history' && (
        <div className="space-y-4">
          {myOrAllClasses.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-12 text-center space-y-3">
              <Radio className="w-10 h-10 text-slate-600 mx-auto" />
              <h4 className="text-base font-black text-white">No Live Classes Created Yet</h4>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Click &ldquo;New Live Class + PDF&rdquo; to start your first live video stream or synchronized Live PDF session.
              </p>
              <button
                type="button"
                onClick={() => setStudioSubTab('create')}
                className="px-5 py-2.5 rounded-xl bg-[#0066FF] text-white text-xs font-bold cursor-pointer"
              >
                + Start Live Class
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myOrAllClasses.map(cls => (
                <div
                  key={cls.id}
                  className={`bg-slate-900 border rounded-3xl p-5 flex flex-col justify-between gap-4 ${
                    cls.status === 'live' ? 'border-rose-500/60 shadow-lg shadow-rose-950/30' : 'border-slate-800'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase flex items-center gap-1 ${
                          cls.status === 'live'
                            ? 'bg-rose-600 text-white'
                            : cls.status === 'scheduled'
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {cls.status === 'live' ? <Radio className="w-3 h-3 animate-pulse" /> : cls.status === 'scheduled' ? <Clock className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
                        <span>{cls.status === 'live' ? 'LIVE NOW' : cls.status}</span>
                      </span>
                      <span className="text-[11px] font-bold text-blue-400">{cls.targetClass} • {cls.subject}</span>
                    </div>

                    <h4 className="text-base font-black text-white leading-snug">{cls.title}</h4>

                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                      <span>By {cls.teacherName}</span>
                      <span>•</span>
                      <span className="uppercase text-slate-300 font-bold">{cls.streamType}</span>
                      {cls.livePdf?.hasPdf && (
                        <>
                          <span>•</span>
                          <span className="text-amber-300 font-bold flex items-center gap-1">
                            <FileText className="w-3 h-3" />
                            Live PDF (P{cls.livePdf.currentPage || 1}/{cls.livePdf.totalPages || 1})
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveStudioId(cls.id);
                          setStudioSubTab('studio');
                        }}
                        className="px-3.5 py-1.5 rounded-xl bg-[#0066FF] hover:bg-blue-600 text-white text-xs font-bold cursor-pointer"
                      >
                        Open Studio
                      </button>

                      {cls.status === 'scheduled' && (
                        <button
                          type="button"
                          onClick={async () => {
                            await updateLiveClass(cls.id, { status: 'live' });
                            setActiveStudioId(cls.id);
                            setStudioSubTab('studio');
                          }}
                          className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                        >
                          Go Live
                        </button>
                      )}

                      {cls.status === 'live' && (
                        <button
                          type="button"
                          onClick={() => endLiveClass(cls.id)}
                          className="px-3 py-1.5 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/40 text-xs font-bold cursor-pointer"
                        >
                          End Class
                        </button>
                      )}

                      {cls.status === 'ended' && (cls.streamType === 'youtube' || cls.streamType === 'direct_url') && cls.streamUrl && (
                        <button
                          type="button"
                          onClick={() => handlePublishReplayVideo(cls)}
                          className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Sparkles className="w-3 h-3" />
                          <span>Save Replay</span>
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => deleteLiveClass(cls.id)}
                      className="p-2 rounded-xl text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                      title="Delete Session"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
