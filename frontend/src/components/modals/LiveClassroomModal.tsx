import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  X,
  Radio,
  User,
  Send,
  ExternalLink,
  Video,
  FileText,
  MessageSquare,
  Pin,
  Clock,
  CheckCircle2,
  Volume2
} from 'lucide-react';
import { api } from '../../api/client';
import { LiveClassSession } from '../../types';
import { LivePdfCanvas } from '../live/LivePdfCanvas';
import { extractVideoId } from '../../utils/mediaExtractor';
import { saveOfflineDoc, isDocOffline } from '../../utils/offlineStorage';
import { recordLearningHistory } from '../../utils/learningHistory';

export const LiveClassroomModal: React.FC = () => {
  const {
    selectedLiveClassForRoom,
    setSelectedLiveClassForRoom,
    currentStudent,
    currentStaff,
    isAdminAuthenticated,
    websiteSettings,
    showToast
  } = useApp();

  const [session, setSession] = useState<LiveClassSession | null>(null);
  const [followTeacher, setFollowTeacher] = useState<boolean>(true);
  const [mobilePane, setMobilePane] = useState<'stage' | 'pdf' | 'chat'>('stage');
  const [chatInput, setChatInput] = useState('');
  const [guestName, setGuestName] = useState('');
  const [isSendingChat, setIsSendingChat] = useState(false);
  const [isOfflineSaved, setIsOfflineSaved] = useState(false);

  // WebRTC Viewer State
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const peerRef = useRef<RTCPeerConnection | null>(null);
  const [rtcStatus, setRtcStatus] = useState<'idle' | 'connecting' | 'connected' | 'waiting'>('idle');
  const lastPdfUpdatedAtRef = useRef<number>(0);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const classId = selectedLiveClassForRoom?.id || '';

  // Initial full load + fast sync polling every 2.2s
  useEffect(() => {
    if (!selectedLiveClassForRoom) {
      setSession(null);
      return;
    }

    setSession(selectedLiveClassForRoom);
    setFollowTeacher(true);
    setMobilePane(selectedLiveClassForRoom.livePdf?.hasPdf ? 'pdf' : 'stage');
    lastPdfUpdatedAtRef.current = selectedLiveClassForRoom.livePdf?.updatedAt || 0;
    if (selectedLiveClassForRoom.livePdf?.hasPdf) {
      setIsOfflineSaved(isDocOffline(`live-pdf-${selectedLiveClassForRoom.id}`));
    }

    recordLearningHistory(
      {
        type: 'video',
        itemId: selectedLiveClassForRoom.id,
        title: `LIVE: ${selectedLiveClassForRoom.title}`,
        subject: selectedLiveClassForRoom.subject,
        targetClass: selectedLiveClassForRoom.targetClass,
        duration: 'LIVE'
      },
      currentStudent?.id || currentStudent?.email
    );

    let cancelled = false;

    const fetchFull = async () => {
      try {
        const res = await api.liveClasses.getOne(selectedLiveClassForRoom.id, false);
        if (!cancelled && res?.data) {
          setSession(res.data);
          lastPdfUpdatedAtRef.current = res.data.livePdf?.updatedAt || 0;
        }
      } catch {}
    };

    fetchFull();

    const interval = window.setInterval(async () => {
      try {
        const res = await api.liveClasses.getOne(selectedLiveClassForRoom.id, true);
        if (cancelled || !res?.data) return;
        const incoming = res.data;
        const incomingPdfUpdated = incoming.livePdf?.updatedAt || 0;

        setSession(prev => {
          if (!prev) return incoming;
          const preservedPdfUrl = prev.livePdf?.pdfUrl || '';
          return {
            ...prev,
            ...incoming,
            livePdf: {
              ...(prev.livePdf || {}),
              ...(incoming.livePdf || {}),
              pdfUrl: incoming.livePdf?.pdfUrl || preservedPdfUrl
            }
          };
        });

        // If teacher uploaded/swapped a new PDF during the live session, fetch full payload
        if (incoming.livePdf?.hasPdf && incomingPdfUpdated > lastPdfUpdatedAtRef.current) {
          lastPdfUpdatedAtRef.current = incomingPdfUpdated;
          const fullRes = await api.liveClasses.getOne(selectedLiveClassForRoom.id, false);
          if (!cancelled && fullRes?.data) {
            setSession(fullRes.data);
          }
        }
      } catch {}
    }, 2200);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [classId]);

  // WebRTC Viewer Connection when streamType === 'webrtc' and status === 'live'
  useEffect(() => {
    if (!session || session.streamType !== 'webrtc' || session.status !== 'live') {
      if (peerRef.current) {
        try {
          peerRef.current.close();
        } catch {}
        peerRef.current = null;
      }
      setRtcStatus('idle');
      return;
    }

    let cancelled = false;
    const viewerPeerId = `viewer-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    let sinceTs = Date.now() - 5000;
    const processedSignals = new Set<string>();

    setRtcStatus('connecting');

    const pc = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
    });
    peerRef.current = pc;

    pc.ontrack = (event) => {
      if (remoteVideoRef.current && event.streams && event.streams[0]) {
        remoteVideoRef.current.srcObject = event.streams[0];
        setRtcStatus('connected');
      }
    };

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        api.liveClasses
          .postSignal(session.id, {
            fromPeerId: viewerPeerId,
            toPeerId: 'broadcaster',
            type: 'ice',
            payload: event.candidate.toJSON ? event.candidate.toJSON() : event.candidate
          })
          .catch(() => {});
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') setRtcStatus('connected');
      if (pc.connectionState === 'failed' || pc.connectionState === 'disconnected') {
        setRtcStatus('waiting');
      }
    };

    // Request stream offer from teacher broadcaster
    api.liveClasses
      .postSignal(session.id, {
        fromPeerId: viewerPeerId,
        toPeerId: 'broadcaster',
        type: 'viewer-join',
        payload: { joinedAt: Date.now() }
      })
      .catch(() => setRtcStatus('waiting'));

    const pollSignals = window.setInterval(async () => {
      try {
        const res = await api.liveClasses.getSignals(session.id, viewerPeerId, sinceTs);
        if (cancelled || !Array.isArray(res?.data)) return;

        for (const sig of res.data) {
          if (processedSignals.has(sig.id)) continue;
          processedSignals.add(sig.id);
          if (sig.createdAt > sinceTs) sinceTs = sig.createdAt;

          if (sig.type === 'offer' && sig.payload) {
            await pc.setRemoteDescription(new RTCSessionDescription(sig.payload));
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            await api.liveClasses.postSignal(session.id, {
              fromPeerId: viewerPeerId,
              toPeerId: 'broadcaster',
              type: 'answer',
              payload: answer
            });
          } else if (sig.type === 'ice' && sig.payload) {
            try {
              await pc.addIceCandidate(new RTCIceCandidate(sig.payload));
            } catch {}
          }
        }
      } catch {}
    }, 1200);

    const standbyTimer = window.setTimeout(() => {
      if (!cancelled) {
        setRtcStatus(prev => (prev === 'connecting' ? 'waiting' : prev));
      }
    }, 8000);

    return () => {
      cancelled = true;
      window.clearInterval(pollSignals);
      window.clearTimeout(standbyTimer);
      try {
        pc.close();
      } catch {}
      peerRef.current = null;
    };
  }, [session?.id, session?.streamType, session?.status]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [session?.chatMessages?.length]);

  if (!selectedLiveClassForRoom || !session) return null;

  const hasPdf = Boolean(session.livePdf?.hasPdf && (session.livePdf?.pdfUrl || session.livePdf?.title));
  const rawStreamUrl = (session.streamUrl || '').trim();
  const ytId = session.streamType === 'youtube' ? extractVideoId(rawStreamUrl, 'youtube') : '';
  const originUrl =
    typeof window !== 'undefined' && window.location.origin && !window.location.origin.startsWith('file') && window.location.origin !== 'null'
      ? window.location.origin
      : 'https://lccedu.vercel.app';
  const ytEmbedUrl = ytId
    ? `https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&rel=0&playsinline=1&enablejsapi=1&origin=${encodeURIComponent(originUrl)}`
    : '';

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text) return;

    const senderName =
      (isAdminAuthenticated ? `Director ${websiteSettings?.directorName || 'Aman Singh Gautam'}` : '') ||
      currentStaff?.name ||
      currentStudent?.name ||
      guestName.trim() ||
      'Student';
    const senderRole = isAdminAuthenticated ? 'admin' : currentStaff ? 'teacher' : 'student';

    setIsSendingChat(true);
    try {
      const res = await api.liveClasses.sendChat(session.id, { senderName, senderRole, text });
      setChatInput('');
      if (Array.isArray(res?.chatMessages)) {
        setSession(prev => (prev ? { ...prev, chatMessages: res.chatMessages } : prev));
      }
    } catch {
      showToast('Could not send message right now.', 'error');
    } finally {
      setIsSendingChat(false);
    }
  };

  const handleDownloadLivePdf = () => {
    const url = session.livePdf?.pdfUrl || '';
    if (!url) return;
    const match = url.match(/\/d\/([a-zA-Z0-9_-]+)/) || url.match(/id=([a-zA-Z0-9_-]+)/);
    const directUrl = match ? `https://drive.google.com/uc?export=download&id=${match[1]}` : url;
    const link = document.createElement('a');
    link.href = directUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.setAttribute('download', `${session.livePdf?.title || session.title}.pdf`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Downloading Live Class PDF...', 'success');
  };

  const handleSaveOfflineLivePdf = () => {
    if (!session.livePdf) return;
    const ok = saveOfflineDoc({
      id: `live-pdf-${session.id}`,
      title: session.livePdf.title || `${session.title} (Live Notes)`,
      category: 'pdf_notes',
      targetClass: session.targetClass,
      subject: session.subject,
      fileUrl: session.livePdf.pdfUrl || '#',
      fileType: 'pdf',
      fileSize: `${session.livePdf.totalPages || 1} Pages`,
      contentSnippet: `Live Class PDF by ${session.teacherName} • ${session.subject}`
    });
    if (ok) {
      setIsOfflineSaved(true);
      showToast('Live PDF saved to Offline Vault!', 'success');
    }
  };

  const renderVideoStage = () => {
    if (session.streamType === 'youtube' && ytEmbedUrl) {
      return (
        <div className="relative w-full aspect-video bg-black rounded-2xl overflow-hidden border border-slate-800">
          <iframe
            src={ytEmbedUrl}
            title={session.title}
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
            allowFullScreen
          />
        </div>
      );
    }

    if (session.streamType === 'webrtc') {
      return (
        <div className="relative w-full aspect-video bg-slate-950 rounded-2xl overflow-hidden border border-slate-800 flex items-center justify-center">
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            controls
            className={`w-full h-full object-contain bg-black ${rtcStatus === 'connected' ? 'block' : 'hidden'}`}
          />
          {rtcStatus !== 'connected' && (
            <div className="p-6 text-center space-y-2.5">
              <div className="w-12 h-12 rounded-2xl bg-rose-500/20 text-rose-400 flex items-center justify-center mx-auto border border-rose-500/30">
                <Radio className="w-6 h-6 animate-pulse" />
              </div>
              <p className="text-xs sm:text-sm font-black text-white">
                {rtcStatus === 'connecting'
                  ? `Connecting to ${session.teacherName}'s Live Stream...`
                  : `${session.teacherName}'s Live Classroom Active`}
              </p>
              <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
                {hasPdf
                  ? 'Follow the synchronized Live PDF slides & teacher pointer on the main stage, or ask doubts in Live Chat.'
                  : 'Teacher camera stream will appear automatically once broadcast starts.'}
              </p>
            </div>
          )}
        </div>
      );
    }

    if (session.streamType === 'meet' && rawStreamUrl) {
      return (
        <div className="w-full aspect-video bg-gradient-to-br from-slate-900 via-blue-950 to-slate-950 rounded-2xl border border-blue-800/50 p-5 flex flex-col items-center justify-center text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#0066FF]/20 text-blue-400 flex items-center justify-center border border-blue-500/30">
            <Video className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-emerald-400 bg-emerald-950 px-2.5 py-0.5 rounded-full border border-emerald-800">
              Live Interactive Video Call
            </span>
            <h4 className="text-sm sm:text-base font-black text-white mt-2">{session.title}</h4>
            <p className="text-xs text-slate-300 mt-1">
              Join the live voice/video room while keeping this Live PDF synced beside you.
            </p>
          </div>
          <a
            href={rawStreamUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-5 py-2.5 rounded-xl bg-[#0066FF] hover:bg-blue-600 text-white text-xs font-black uppercase tracking-wider flex items-center gap-2 shadow-lg"
          >
            <ExternalLink className="w-4 h-4" />
            <span>Join Live Video Room</span>
          </a>
        </div>
      );
    }

    if (session.streamType === 'direct_url' && rawStreamUrl) {
      const isDirectMedia = /\.(mp4|webm|ogg|m3u8)(\?.*)?$/i.test(rawStreamUrl);
      return (
        <div className="relative w-full aspect-video bg-black rounded-2xl overflow-hidden border border-slate-800">
          {isDirectMedia ? (
            <video src={rawStreamUrl} controls autoPlay playsInline className="w-full h-full object-contain" />
          ) : (
            <iframe src={rawStreamUrl} title={session.title} className="w-full h-full border-0" allowFullScreen />
          )}
        </div>
      );
    }

    return (
      <div className="w-full rounded-2xl bg-gradient-to-r from-blue-950 via-slate-900 to-indigo-950 border border-blue-800/40 p-4 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0">
          <Volume2 className="w-5 h-5 animate-pulse" />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-black text-white truncate">Live PDF &amp; Interactive Board Session</p>
          <p className="text-[11px] text-slate-300 truncate">
            {session.teacherName} is presenting live slides &amp; annotations
          </p>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-3 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="w-full h-full sm:h-[95vh] sm:max-w-7xl bg-slate-950 text-white sm:rounded-3xl border-0 sm:border border-slate-800 shadow-2xl flex flex-col overflow-hidden">
        {/* Top Live Status Header */}
        <div className="px-4 py-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 shrink-0 ${
                session.status === 'live'
                  ? 'bg-rose-600 text-white'
                  : session.status === 'scheduled'
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-700 text-slate-200'
              }`}
            >
              {session.status === 'live' ? (
                <span className="w-2 h-2 rounded-full bg-white animate-ping" />
              ) : session.status === 'scheduled' ? (
                <Clock className="w-3 h-3" />
              ) : (
                <CheckCircle2 className="w-3 h-3" />
              )}
              <span>{session.status === 'live' ? 'LIVE NOW' : session.status}</span>
            </span>

            <div className="min-w-0">
              <h3 className="text-xs sm:text-base font-black text-white truncate">{session.title}</h3>
              <p className="text-[10px] sm:text-xs text-slate-400 truncate flex items-center gap-1.5">
                <User className="w-3 h-3 text-blue-400 shrink-0" />
                <span>{session.teacherName}</span>
                <span>•</span>
                <span>{session.subject}</span>
                <span>•</span>
                <span className="text-amber-300 font-bold">{session.targetClass}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            id="btn-close-live-classroom"
            onClick={() => setSelectedLiveClassForRoom(null)}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
            aria-label="Close Live Classroom"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Pinned Teacher Board Note */}
        {session.pinnedNote && (
          <div className="px-4 py-2 bg-amber-500/15 border-b border-amber-500/30 flex items-center gap-2 text-xs text-amber-200 shrink-0">
            <Pin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="font-bold text-amber-300 shrink-0">Board Note:</span>
            <span className="truncate">{session.pinnedNote}</span>
          </div>
        )}

        {/* Mobile View Switcher */}
        <div className="lg:hidden px-3 py-2 bg-slate-900/90 border-b border-slate-800 flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setMobilePane('stage')}
            className={`flex-1 py-1.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
              mobilePane === 'stage' ? 'bg-[#0066FF] text-white' : 'bg-slate-800 text-slate-300'
            }`}
          >
            <Video className="w-3.5 h-3.5" />
            <span>Stream</span>
          </button>
          {hasPdf && (
            <button
              type="button"
              onClick={() => setMobilePane('pdf')}
              className={`flex-1 py-1.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                mobilePane === 'pdf' ? 'bg-[#0066FF] text-white' : 'bg-slate-800 text-slate-300'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Live PDF (P{session.livePdf?.currentPage || 1})</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setMobilePane('chat')}
            className={`flex-1 py-1.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
              mobilePane === 'chat' ? 'bg-[#0066FF] text-white' : 'bg-slate-800 text-slate-300'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Doubts ({session.chatMessages?.length || 0})</span>
          </button>
        </div>

        {/* Main Classroom Grid */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3 p-3 overflow-hidden">
          {/* Live PDF Main Stage (when hasPdf is true) */}
          {hasPdf && (
            <div
              className={`lg:col-span-8 min-h-0 flex flex-col ${
                mobilePane === 'pdf' ? 'flex h-full' : 'hidden lg:flex'
              }`}
            >
              <LivePdfCanvas
                pdfUrl={session.livePdf?.pdfUrl || ''}
                title={session.livePdf?.title || session.title}
                subtitle={`${session.subject} • ${session.targetClass} • Live by ${session.teacherName}`}
                totalPages={session.livePdf?.totalPages || 1}
                currentPage={session.livePdf?.currentPage || 1}
                annotations={session.livePdf?.annotations || []}
                laserPointer={session.livePdf?.laserPointer || null}
                isPresenter={false}
                allowDownload={session.livePdf?.allowDownload !== false}
                followTeacher={followTeacher}
                onToggleFollowTeacher={setFollowTeacher}
                onDownload={handleDownloadLivePdf}
                onSaveOffline={handleSaveOfflineLivePdf}
                isOfflineSaved={isOfflineSaved}
              />
            </div>
          )}

          {/* Video Stream + Live Doubt Chat Column */}
          <div
            className={`${hasPdf ? 'lg:col-span-4' : 'lg:col-span-12 max-w-5xl mx-auto w-full'} min-h-0 flex flex-col gap-3 ${
              mobilePane === 'pdf' ? 'hidden lg:flex' : 'flex h-full'
            }`}
          >
            <div className={mobilePane === 'chat' ? 'hidden lg:block' : 'block'}>
              {renderVideoStage()}
            </div>

            {/* Live Doubt Chat Box */}
            <div
              className={`flex-1 min-h-0 bg-slate-900 border border-slate-800 rounded-2xl flex flex-col overflow-hidden ${
                mobilePane === 'stage' && hasPdf ? 'hidden lg:flex' : 'flex'
              }`}
            >
              <div className="px-3.5 py-2.5 border-b border-slate-800 flex items-center justify-between text-xs">
                <span className="font-black text-white flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Live Class Doubts &amp; Chat</span>
                </span>
                <span className="text-[10px] text-emerald-400 font-bold bg-emerald-950 px-2 py-0.5 rounded-full border border-emerald-800">
                  Live Sync
                </span>
              </div>

              <div className="flex-1 overflow-y-auto p-3 space-y-2 text-xs">
                {(!session.chatMessages || session.chatMessages.length === 0) ? (
                  <p className="text-center text-slate-500 py-8 text-[11px]">
                    No doubts asked yet. Ask your question below and {session.teacherName} will see it live!
                  </p>
                ) : (
                  session.chatMessages.map(m => {
                    const isTeacher = m.senderRole === 'teacher' || m.senderRole === 'staff' || m.senderRole === 'admin';
                    return (
                      <div
                        key={m.id}
                        className={`p-2.5 rounded-xl border ${
                          isTeacher
                            ? 'bg-blue-950/60 border-blue-700/60'
                            : 'bg-slate-950/80 border-slate-800'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-0.5">
                          <span className={`font-black text-[11px] ${isTeacher ? 'text-amber-300' : 'text-blue-300'}`}>
                            {m.senderName} {isTeacher ? '• FACULTY' : ''}
                          </span>
                          <span className="text-[9px] text-slate-500">
                            {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-slate-200 leading-snug break-words">{m.text}</p>
                      </div>
                    );
                  })
                )}
                <div ref={chatEndRef} />
              </div>

              <form onSubmit={handleSendChat} className="p-2.5 border-t border-slate-800 bg-slate-950/60 space-y-2">
                {!currentStudent && !currentStaff && !isAdminAuthenticated && (
                  <input
                    type="text"
                    value={guestName}
                    onChange={e => setGuestName(e.target.value)}
                    placeholder="Your Name (optional)"
                    className="w-full px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                  />
                )}
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    id="input-live-class-chat"
                    value={chatInput}
                    onChange={e => setChatInput(e.target.value)}
                    placeholder="Ask a doubt or comment live..."
                    className="flex-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                  />
                  <button
                    type="submit"
                    id="btn-send-live-chat"
                    disabled={isSendingChat || !chatInput.trim()}
                    className="px-3.5 py-2 rounded-xl bg-[#0066FF] hover:bg-blue-600 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
