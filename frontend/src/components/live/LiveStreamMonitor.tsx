import React, { useEffect, useRef, useState } from 'react';
import {
  Video,
  VideoOff,
  Mic,
  MicOff,
  MonitorUp
} from 'lucide-react';
import { LiveClassSession } from '../../types';
import { api } from '../../api/client';
import { extractVideoId } from '../../utils/mediaExtractor';

interface LiveStreamMonitorProps {
  session: LiveClassSession;
  onToast: (msg: string, type?: 'success' | 'info' | 'error' | 'warning') => void;
}

export const LiveStreamMonitor: React.FC<LiveStreamMonitorProps> = ({ session, onToast }) => {
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const peersRef = useRef<Map<string, RTCPeerConnection>>(new Map());

  const [isStreamingMedia, setIsStreamingMedia] = useState(false);
  const [isMicMuted, setIsMicMuted] = useState(false);
  const [isCamOff, setIsCamOff] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [mediaNotice, setMediaNotice] = useState('');

  const stopLocalMedia = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(t => t.stop());
      localStreamRef.current = null;
    }
    peersRef.current.forEach(pc => {
      try {
        pc.close();
      } catch {}
    });
    peersRef.current.clear();
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = null;
    }
    setIsStreamingMedia(false);
    setIsScreenSharing(false);
    setIsMicMuted(false);
    setIsCamOff(false);
  };

  useEffect(() => {
    if (session.status !== 'live') {
      stopLocalMedia();
    }
    return () => {
      stopLocalMedia();
    };
  }, [session.id, session.status]);

  // WebRTC Broadcaster Signal Listener
  useEffect(() => {
    if (session.streamType !== 'webrtc' || session.status !== 'live' || !isStreamingMedia) {
      return;
    }

    let cancelled = false;
    let sinceTs = Date.now() - 10000;
    const processed = new Set<string>();

    const poll = window.setInterval(async () => {
      try {
        const res = await api.liveClasses.getSignals(session.id, 'broadcaster', sinceTs);
        if (cancelled || !Array.isArray(res?.data)) return;

        for (const sig of res.data) {
          if (processed.has(sig.id)) continue;
          processed.add(sig.id);
          if (sig.createdAt > sinceTs) sinceTs = sig.createdAt;

          const viewerId = sig.fromPeerId;
          if (!viewerId) continue;

          if (sig.type === 'viewer-join') {
            const existingPc = peersRef.current.get(viewerId);
            if (existingPc) {
              try {
                existingPc.close();
              } catch {}
            }

            const pc = new RTCPeerConnection({
              iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
            });
            peersRef.current.set(viewerId, pc);

            if (localStreamRef.current) {
              localStreamRef.current.getTracks().forEach(track => {
                pc.addTrack(track, localStreamRef.current!);
              });
            }

            pc.onicecandidate = (event) => {
              if (event.candidate) {
                api.liveClasses
                  .postSignal(session.id, {
                    fromPeerId: 'broadcaster',
                    toPeerId: viewerId,
                    type: 'ice',
                    payload: event.candidate.toJSON ? event.candidate.toJSON() : event.candidate
                  })
                  .catch(() => {});
              }
            };

            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
            await api.liveClasses.postSignal(session.id, {
              fromPeerId: 'broadcaster',
              toPeerId: viewerId,
              type: 'offer',
              payload: offer
            });
          } else if (sig.type === 'answer' && sig.payload) {
            const pc = peersRef.current.get(viewerId);
            if (pc) {
              await pc.setRemoteDescription(new RTCSessionDescription(sig.payload));
            }
          } else if (sig.type === 'ice' && sig.payload) {
            const pc = peersRef.current.get(viewerId);
            if (pc) {
              try {
                await pc.addIceCandidate(new RTCIceCandidate(sig.payload));
              } catch {}
            }
          }
        }
      } catch {}
    }, 1200);

    return () => {
      cancelled = true;
      window.clearInterval(poll);
    };
  }, [session.id, session.streamType, session.status, isStreamingMedia]);

  const startCameraStream = async () => {
    setMediaNotice('');
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setMediaNotice('Browser camera API unavailable here. You can still use Screen Share, YouTube Live, or Live PDF.');
        return;
      }
      stopLocalMedia();
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      localStreamRef.current = stream;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }
      setIsStreamingMedia(true);
      setIsScreenSharing(false);
      onToast('Camera & Mic active! Ready to stream live.', 'success');
    } catch (err: any) {
      setMediaNotice(
        err?.name === 'NotAllowedError'
          ? 'Camera/Mic permission denied. Allow permission or use Screen Share / YouTube Live / Live PDF mode.'
          : 'No camera detected on this device. You can still share your Screen, YouTube Live, or teach with Live PDF.'
      );
      onToast('Camera unavailable on this device — Live PDF & Screen Share ready!', 'info');
    }
  };

  const startScreenShare = async () => {
    setMediaNotice('');
    try {
      if (!navigator.mediaDevices || !(navigator.mediaDevices as any).getDisplayMedia) {
        setMediaNotice('Screen sharing is not supported in this browser/WebView.');
        return;
      }
      stopLocalMedia();
      const stream = await (navigator.mediaDevices as any).getDisplayMedia({ video: true, audio: true });
      localStreamRef.current = stream;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }
      stream.getVideoTracks()[0]?.addEventListener('ended', () => {
        stopLocalMedia();
      });
      setIsStreamingMedia(true);
      setIsScreenSharing(true);
      onToast('Screen Share broadcast active!', 'success');
    } catch {
      onToast('Screen share cancelled.', 'info');
    }
  };

  const toggleMic = () => {
    if (!localStreamRef.current) return;
    const nextMuted = !isMicMuted;
    localStreamRef.current.getAudioTracks().forEach(t => {
      t.enabled = !nextMuted;
    });
    setIsMicMuted(nextMuted);
  };

  const toggleCam = () => {
    if (!localStreamRef.current) return;
    const nextOff = !isCamOff;
    localStreamRef.current.getVideoTracks().forEach(t => {
      t.enabled = !nextOff;
    });
    setIsCamOff(nextOff);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-1.5">
          <Video className="w-4 h-4 text-rose-400" />
          <span>Live Stream Monitor</span>
        </span>
        <span className="text-[10px] font-bold text-slate-400 uppercase">{session.streamType}</span>
      </div>

      {session.streamType === 'webrtc' ? (
        <div className="space-y-2.5">
          <div className="aspect-video bg-slate-950 rounded-xl overflow-hidden border border-slate-800 flex items-center justify-center relative">
            <video
              ref={localVideoRef}
              autoPlay
              muted
              playsInline
              className={`w-full h-full object-cover ${isStreamingMedia ? 'block' : 'hidden'}`}
            />
            {!isStreamingMedia && (
              <div className="text-center p-4 space-y-1.5">
                <VideoOff className="w-7 h-7 text-slate-600 mx-auto" />
                <p className="text-[11px] text-slate-400 font-medium">
                  Click below to start Camera/Mic or Share Screen.
                </p>
              </div>
            )}
            {isStreamingMedia && (
              <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-black">
                {isScreenSharing ? 'SCREEN LIVE' : 'CAM LIVE'}
              </span>
            )}
          </div>

          {mediaNotice && (
            <p className="text-[11px] text-amber-300 bg-amber-950/40 border border-amber-800/50 rounded-xl p-2.5">
              {mediaNotice}
            </p>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={startCameraStream}
              className="px-3 py-2 rounded-xl bg-[#0066FF] hover:bg-blue-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Video className="w-3.5 h-3.5" />
              <span>{isStreamingMedia && !isScreenSharing ? 'Restart Cam' : 'Start Camera'}</span>
            </button>
            <button
              type="button"
              onClick={startScreenShare}
              className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <MonitorUp className="w-3.5 h-3.5" />
              <span>Share Screen</span>
            </button>
          </div>

          {isStreamingMedia && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleMic}
                className={`flex-1 py-1.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1 cursor-pointer ${
                  isMicMuted ? 'bg-rose-950 text-rose-300 border border-rose-800' : 'bg-slate-800 text-slate-200'
                }`}
              >
                {isMicMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                <span>{isMicMuted ? 'Unmute' : 'Mute'}</span>
              </button>
              <button
                type="button"
                onClick={toggleCam}
                className={`flex-1 py-1.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1 cursor-pointer ${
                  isCamOff ? 'bg-rose-950 text-rose-300 border border-rose-800' : 'bg-slate-800 text-slate-200'
                }`}
              >
                {isCamOff ? <VideoOff className="w-3.5 h-3.5" /> : <Video className="w-3.5 h-3.5" />}
                <span>{isCamOff ? 'Cam On' : 'Cam Off'}</span>
              </button>
              <button
                type="button"
                onClick={stopLocalMedia}
                className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
              >
                Stop
              </button>
            </div>
          )}
        </div>
      ) : session.streamType === 'youtube' && session.streamUrl ? (
        <div className="aspect-video rounded-xl overflow-hidden bg-black border border-slate-800">
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${extractVideoId(session.streamUrl, 'youtube')}?rel=0`}
            title={session.title}
            className="w-full h-full border-0"
            allowFullScreen
          />
        </div>
      ) : (
        <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 space-y-2">
          <p className="font-bold text-white">
            {session.streamType === 'meet'
              ? 'Live Meet / Zoom Room Linked'
              : session.streamType === 'direct_url'
              ? 'Direct Video Stream Linked'
              : 'Live Interactive PDF Mode Active'}
          </p>
          {session.streamUrl && (
            <a
              href={session.streamUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-400 hover:underline break-all block text-[11px]"
            >
              {session.streamUrl}
            </a>
          )}
        </div>
      )}
    </div>
  );
};
