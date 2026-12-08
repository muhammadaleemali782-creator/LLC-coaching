import React, { useEffect, useRef, useState } from 'react';
import { ShieldAlert, Lock } from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '../../context/AppContext';

export const ScreenProtectionGuard: React.FC = () => {
  const { websiteSettings, isAdminAuthenticated, currentStudent, currentStaff } = useApp();
  const [isBlackout, setIsBlackout] = useState(false);
  const [isWindowBlurred, setIsWindowBlurred] = useState(false);
  const blackoutTimerRef = useRef<number | null>(null);
  const activePointersRef = useRef<Set<number>>(new Set());

  // Enabled by default across web + Student/Staff APKs unless Admin explicitly disables it; Admin session is exempt
  const isProtectionActive = websiteSettings?.enableScreenshotProtection !== false && !isAdminAuthenticated;

  // Sync runtime FLAG_SECURE on Android WebView bridge + body protection class
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.body.classList.toggle('lcc-capture-protected', isProtectionActive);
    }
    try {
      (window as any).AndroidSecurityBridge?.setScreenshotProtection?.(isProtectionActive);
    } catch {}
    return () => {
      if (typeof document !== 'undefined') {
        document.body.classList.remove('lcc-capture-protected');
      }
    };
  }, [isProtectionActive]);

  useEffect(() => {
    if (!isProtectionActive) {
      setIsBlackout(false);
      setIsWindowBlurred(false);
      return;
    }

    const triggerBlackout = (message: string) => {
      setIsBlackout(true);
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText('Protected Content - L.C.C. Coaching Center').catch(() => {});
        }
      } catch {}

      toast.error(message, {
        id: 'anti-screenshot-alert',
        duration: 3500,
        icon: <ShieldAlert className="w-5 h-5 text-red-500" />
      });

      if (blackoutTimerRef.current) {
        window.clearTimeout(blackoutTimerRef.current);
      }
      blackoutTimerRef.current = window.setTimeout(() => {
        setIsBlackout(false);
        blackoutTimerRef.current = null;
      }, 3200);
    };

    // 1. Desktop PrintScreen, Snipping Tool, Save, Print & DevTools shortcuts
    const handleKeyDown = (e: KeyboardEvent) => {
      const k = (e.key || '').toLowerCase();
      if (e.key === 'PrintScreen' || e.code === 'PrintScreen' || e.keyCode === 44) {
        e.preventDefault();
        triggerBlackout('Screenshot attempt detected! Screen has been blacked out.');
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && ['s', '3', '4', '5'].includes(k)) {
        e.preventDefault();
        triggerBlackout('Screen capture shortcut blocked.');
        return;
      }
      if ((e.ctrlKey || e.metaKey) && ['p', 's', 'u'].includes(k)) {
        e.preventDefault();
        triggerBlackout('Saving/printing protected content is disabled.');
        return;
      }
      if (e.key === 'F12' || ((e.ctrlKey || e.metaKey) && e.shiftKey && ['i', 'j', 'c'].includes(k))) {
        e.preventDefault();
        triggerBlackout('Developer inspect blocked for content security.');
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'PrintScreen' || e.code === 'PrintScreen' || e.keyCode === 44) {
        triggerBlackout('Screenshot attempt detected!');
      }
    };

    // 2. Mobile 3-finger screenshot gesture detection (TouchEvent + PointerEvent tracking)
    const handleTouchDetect = (e: TouchEvent) => {
      if (e.touches && e.touches.length >= 3) {
        triggerBlackout('Multi-finger screenshot gesture blocked!');
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      activePointersRef.current.add(e.pointerId);
      if (activePointersRef.current.size >= 3) {
        triggerBlackout('Multi-finger capture gesture blocked!');
      }
    };

    const handlePointerClear = (e: PointerEvent) => {
      activePointersRef.current.delete(e.pointerId);
    };

    // 3. Native Android 14+ ScreenCaptureCallback bridge event
    const handleNativeCapture = () => {
      triggerBlackout('System screenshot attempt detected! Capture blocked.');
    };

    // 4. Focus loss / app switcher / notification panel screen-recorder pull-down
    const handleBlur = () => setIsWindowBlurred(true);
    const handleFocus = () => setIsWindowBlurred(false);
    const handleVisibilityChange = () => setIsWindowBlurred(Boolean(document.hidden));

    // 5. Block right-click save, image drag, and copying protected body text (allow inside editable fields)
    const handleContextMenu = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'IMG' || target.closest('.protected-media') || target.closest('#lightbox-modal'))) {
        e.preventDefault();
        toast.info('Right-click image saving is disabled for copyright protection.', { id: 'ctx-prevent' });
      }
    };

    const handleDragStart = (e: DragEvent) => {
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'IMG' || target.closest('.protected-media'))) {
        e.preventDefault();
      }
    };

    const handleCopyOrCut = (e: ClipboardEvent) => {
      const activeTag = (document.activeElement?.tagName || '').toUpperCase();
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;
      e.preventDefault();
      toast.info('Copying protected coaching materials is disabled.', { id: 'copy-prevent' });
    };

    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('keyup', handleKeyUp, true);
    window.addEventListener('touchstart', handleTouchDetect, { capture: true, passive: true });
    window.addEventListener('touchmove', handleTouchDetect, { capture: true, passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { capture: true, passive: true });
    window.addEventListener('pointerup', handlePointerClear, { capture: true, passive: true });
    window.addEventListener('pointercancel', handlePointerClear, { capture: true, passive: true });
    window.addEventListener('lcc-screenshot-attempt', handleNativeCapture);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);
    window.addEventListener('pagehide', handleBlur);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('dragstart', handleDragStart);
    document.addEventListener('copy', handleCopyOrCut);
    document.addEventListener('cut', handleCopyOrCut);

    return () => {
      if (blackoutTimerRef.current) {
        window.clearTimeout(blackoutTimerRef.current);
      }
      activePointersRef.current.clear();
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('keyup', handleKeyUp, true);
      window.removeEventListener('touchstart', handleTouchDetect, true);
      window.removeEventListener('touchmove', handleTouchDetect, true);
      window.removeEventListener('pointerdown', handlePointerDown, true);
      window.removeEventListener('pointerup', handlePointerClear, true);
      window.removeEventListener('pointercancel', handlePointerClear, true);
      window.removeEventListener('lcc-screenshot-attempt', handleNativeCapture);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('pagehide', handleBlur);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('dragstart', handleDragStart);
      document.removeEventListener('copy', handleCopyOrCut);
      document.removeEventListener('cut', handleCopyOrCut);
    };
  }, [isProtectionActive]);

  if (!isProtectionActive) {
    return null;
  }

  /* ponytail: web browsers cannot block OS hardware buttons (Power+VolDown); native APKs enforce WindowManager.FLAG_SECURE at OS level, while web enforces gesture/blur blackout + traceable watermark deterrence. */
  const watermarkLabel = currentStudent
    ? `LCC SECURED • ${currentStudent.name} (${currentStudent.phone || currentStudent.email})`
    : currentStaff
    ? `LCC FACULTY • ${currentStaff.name}`
    : 'L.C.C. PROTECTED • VARANASI';

  return (
    <>
      {/* Subtle forensic deterrent watermark when viewing protected content */}
      {!isBlackout && !isWindowBlurred && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-[9990] pointer-events-none select-none overflow-hidden opacity-[0.06] flex flex-wrap items-center justify-around gap-16 rotate-[-22deg] scale-125"
        >
          {[0, 1, 2, 3, 4, 5].map(idx => (
            <span key={idx} className="text-[11px] font-black tracking-widest text-slate-900 dark:text-white whitespace-nowrap uppercase">
              {watermarkLabel}
            </span>
          ))}
        </div>
      )}

      {/* Full Blackout Curtain on capture trigger / blur / multi-finger swipe */}
      {(isBlackout || isWindowBlurred) && (
        <div
          id="anti-screenshot-blackout"
          className="fixed inset-0 z-[999999] bg-black flex flex-col items-center justify-center p-6 text-center select-none cursor-not-allowed transition-opacity duration-75"
        >
          <div className="max-w-md p-8 rounded-3xl bg-neutral-950 border border-neutral-800 shadow-2xl flex flex-col items-center space-y-4 animate-in zoom-in-95 duration-100">
            <div className="w-16 h-16 rounded-2xl bg-red-950/80 border border-red-800 flex items-center justify-center text-red-400 shadow-lg shadow-red-900/30">
              <ShieldAlert className="w-9 h-9" />
            </div>
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-900/40 text-red-300 text-[11px] font-bold uppercase tracking-wider border border-red-700/50">
                <Lock className="w-3.5 h-3.5" />
                <span>Anti-Capture Protection Active</span>
              </div>
              <h2 className="text-xl font-black text-white tracking-tight">
                Screen Recording &amp; Screenshots Restricted
              </h2>
              <p className="text-xs text-neutral-400 font-medium leading-relaxed">
                All coaching center media, student photos, and materials are protected. Content is automatically blacked out during capture attempts.
              </p>
            </div>
            <p className="text-[10px] text-neutral-500 font-mono">
              Tap or return to app to resume viewing
            </p>
          </div>
        </div>
      )}
    </>
  );
};
