import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import {
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  PenTool,
  Highlighter,
  MousePointer,
  Eraser,
  Undo2,
  Trash2,
  Download,
  DownloadCloud,
  Check,
  Radio,
  ExternalLink
} from 'lucide-react';
import { LivePdfAnnotationStroke, LivePdfLaserPointer } from '../../types';

// Wire up local bundled pdf.js worker (exists in frontend/public/pdf.worker.min.mjs)
if (typeof window !== 'undefined' && pdfjsLib?.GlobalWorkerOptions) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = './pdf.worker.min.mjs';
}

type PresenterTool = 'cursor' | 'laser' | 'pen' | 'highlighter' | 'eraser';

interface LivePdfCanvasProps {
  pdfUrl?: string;
  title: string;
  subtitle?: string;
  totalPages: number;
  currentPage: number;
  annotations?: LivePdfAnnotationStroke[];
  laserPointer?: LivePdfLaserPointer | null;
  isPresenter?: boolean;
  allowDownload?: boolean;
  followTeacher?: boolean;
  onToggleFollowTeacher?: (follow: boolean) => void;
  onPageChange?: (nextPage: number) => void;
  onTotalPagesDetected?: (total: number) => void;
  onAnnotationsChange?: (nextAnnotations: LivePdfAnnotationStroke[]) => void;
  onLaserMove?: (pointer: LivePdfLaserPointer | null) => void;
  onDownload?: () => void;
  onSaveOffline?: () => void;
  isOfflineSaved?: boolean;
}

const COLORS = [
  { id: 'red', hex: '#ef4444', label: 'Red' },
  { id: 'blue', hex: '#2563eb', label: 'Blue' },
  { id: 'amber', hex: '#f59e0b', label: 'Yellow' },
  { id: 'emerald', hex: '#10b981', label: 'Green' }
];

const decodeDataUriToUint8Array = (dataUri: string): Uint8Array | null => {
  try {
    const commaIdx = dataUri.indexOf(',');
    if (commaIdx === -1) return null;
    const base64 = dataUri.slice(commaIdx + 1).replace(/\s/g, '');
    const binaryStr = window.atob(base64);
    const bytes = new Uint8Array(binaryStr.length);
    for (let i = 0; i < binaryStr.length; i++) {
      bytes[i] = binaryStr.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
};

export const LivePdfCanvas: React.FC<LivePdfCanvasProps> = ({
  pdfUrl = '',
  title,
  subtitle = 'Live Class PDF',
  totalPages,
  currentPage,
  annotations = [],
  laserPointer = null,
  isPresenter = false,
  allowDownload = true,
  followTeacher = true,
  onToggleFollowTeacher,
  onPageChange,
  onTotalPagesDetected,
  onAnnotationsChange,
  onLaserMove,
  onDownload,
  onSaveOffline,
  isOfflineSaved = false
}) => {
  const pdfCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const renderTaskRef = useRef<any>(null);

  const [pdfDoc, setPdfDoc] = useState<any>(null);
  const [detectedTotalPages, setDetectedTotalPages] = useState<number>(Math.max(1, totalPages || 1));
  const [localPage, setLocalPage] = useState<number>(Math.max(1, currentPage || 1));
  const [scale, setScale] = useState<number>(1.0);
  const [loading, setLoading] = useState<boolean>(false);
  const [useBoardFallback, setUseBoardFallback] = useState<boolean>(false);
  const [canvasAspect, setCanvasAspect] = useState<{ w: number; h: number }>({ w: 620, h: 880 });

  // Presenter tools
  const [tool, setTool] = useState<PresenterTool>('cursor');
  const [strokeColor, setStrokeColor] = useState<string>('#ef4444');
  const [draftStroke, setDraftStroke] = useState<LivePdfAnnotationStroke | null>(null);
  const isDrawingRef = useRef<boolean>(false);
  const lastLaserSentRef = useRef<number>(0);

  const rawUrl = (pdfUrl || '').trim();
  const isDataPdf = rawUrl.startsWith('data:application/pdf') || rawUrl.startsWith('data:application/octet-stream');
  const driveMatch = !isDataPdf ? (rawUrl.match(/\/d\/([a-zA-Z0-9_-]+)/) || rawUrl.match(/id=([a-zA-Z0-9_-]+)/)) : null;
  const driveEmbedUrl = driveMatch ? `https://drive.google.com/file/d/${driveMatch[1]}/preview` : null;

  const effectiveTotalPages = Math.max(1, detectedTotalPages || totalPages || 1);
  const activePage = isPresenter
    ? Math.min(effectiveTotalPages, Math.max(1, currentPage || 1))
    : followTeacher
    ? Math.min(effectiveTotalPages, Math.max(1, currentPage || 1))
    : Math.min(effectiveTotalPages, Math.max(1, localPage || 1));

  // Keep student localPage synced when followTeacher is true
  useEffect(() => {
    if (followTeacher || isPresenter) {
      setLocalPage(Math.min(effectiveTotalPages, Math.max(1, currentPage || 1)));
    }
  }, [currentPage, followTeacher, isPresenter, effectiveTotalPages]);

  // Load PDF document via pdfjs-dist (supports uploaded base64 Data URI and direct URLs)
  useEffect(() => {
    let cancelled = false;
    setPdfDoc(null);

    if (!rawUrl || driveEmbedUrl) {
      setUseBoardFallback(!driveEmbedUrl);
      setLoading(false);
      return;
    }

    setLoading(true);
    setUseBoardFallback(false);

    const load = async () => {
      try {
        let docInput: any;
        if (rawUrl.startsWith('data:')) {
          const bytes = decodeDataUriToUint8Array(rawUrl);
          if (!bytes) throw new Error('Invalid PDF data URI');
          docInput = { data: bytes };
        } else {
          const normalized = rawUrl.startsWith('/') && !rawUrl.startsWith('//') ? `.${rawUrl}` : rawUrl;
          docInput = { url: normalized, disableFontFace: false };
        }

        const loadingTask = pdfjsLib.getDocument(docInput);
        const doc = await loadingTask.promise;
        if (cancelled) return;

        setPdfDoc(doc);
        const num = Math.max(1, doc.numPages || 1);
        setDetectedTotalPages(num);
        if (isPresenter && onTotalPagesDetected && num !== totalPages) {
          onTotalPagesDetected(num);
        }
        setUseBoardFallback(false);
        setLoading(false);
      } catch {
        if (cancelled) return;
        setPdfDoc(null);
        setUseBoardFallback(true);
        setDetectedTotalPages(Math.max(1, totalPages || 1));
        setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [rawUrl, driveEmbedUrl]);

  // Render PDF page OR crisp fallback live slide canvas
  useEffect(() => {
    if (driveEmbedUrl || !pdfCanvasRef.current) return;
    const canvas = pdfCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cancelled = false;

    const renderFallbackSlide = () => {
      const baseWidth = 620;
      const baseHeight = 880;
      const dpr = 2;
      canvas.width = baseWidth * dpr;
      canvas.height = baseHeight * dpr;
      setCanvasAspect({ w: baseWidth, h: baseHeight });

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, baseWidth, baseHeight);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.strokeRect(0, 0, baseWidth, baseHeight);

      // Header
      ctx.fillStyle = '#0B3B95';
      ctx.fillRect(0, 0, baseWidth, 72);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 16px system-ui, -apple-system, sans-serif';
      ctx.fillText('L.C.C. LIVE CLASSROOM BOARD', 28, 33);
      ctx.font = '11px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = '#bfdbfe';
      ctx.fillText(subtitle.toUpperCase(), 28, 53);

      // Page Pill
      ctx.fillStyle = '#1e40af';
      ctx.beginPath();
      ctx.roundRect(baseWidth - 134, 20, 108, 32, 8);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`PAGE ${activePage} / ${effectiveTotalPages}`, baseWidth - 80, 40);
      ctx.textAlign = 'left';

      // Title
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
      ctx.fillText(title || 'Live Class Presentation', 28, 114);

      // Ruled grid lines for clean teaching background
      ctx.strokeStyle = '#f1f5f9';
      ctx.lineWidth = 1;
      for (let y = 150; y < baseHeight - 60; y += 34) {
        ctx.beginPath();
        ctx.moveTo(28, y);
        ctx.lineTo(baseWidth - 28, y);
        ctx.stroke();
      }

      ctx.fillStyle = '#64748b';
      ctx.font = '12px system-ui, -apple-system, sans-serif';
      ctx.fillText(
        rawUrl
          ? 'Interactive Live PDF Slide — Teacher annotations & laser pointer appear live here.'
          : 'Live Interactive Teaching Canvas — Upload a PDF anytime or draw directly here.',
        28,
        142
      );

      // Footer
      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px system-ui, -apple-system, sans-serif';
      ctx.fillText('Learning Coaching Center (L.C.C.) • Synchronized Live Session', 28, baseHeight - 20);
      ctx.restore();
    };

    if (pdfDoc && !useBoardFallback) {
      const safePage = Math.min(pdfDoc.numPages || 1, Math.max(1, activePage));
      pdfDoc
        .getPage(safePage)
        .then((page: any) => {
          if (cancelled) return;
          const viewport = page.getViewport({ scale: 2.0 });
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          setCanvasAspect({ w: viewport.width, h: viewport.height });

          if (renderTaskRef.current?.cancel) {
            try {
              renderTaskRef.current.cancel();
            } catch {}
          }
          const task = page.render({ canvasContext: ctx, viewport });
          renderTaskRef.current = task;
          return task.promise;
        })
        .catch(() => {
          if (!cancelled) {
            renderFallbackSlide();
          }
        });
    } else {
      renderFallbackSlide();
    }

    return () => {
      cancelled = true;
    };
  }, [pdfDoc, useBoardFallback, activePage, effectiveTotalPages, title, subtitle, rawUrl, driveEmbedUrl]);

  // Draw annotations onto overlay canvas whenever page, size, or strokes change
  useEffect(() => {
    const overlay = overlayCanvasRef.current;
    if (!overlay) return;
    const ctx = overlay.getContext('2d');
    if (!ctx) return;

    const w = canvasAspect.w * 2;
    const h = canvasAspect.h * 2;
    if (overlay.width !== w || overlay.height !== h) {
      overlay.width = w;
      overlay.height = h;
    }

    ctx.clearRect(0, 0, overlay.width, overlay.height);

    const pageStrokes = [
      ...(annotations || []).filter(s => s.page === activePage),
      ...(draftStroke && draftStroke.page === activePage ? [draftStroke] : [])
    ];

    for (const stroke of pageStrokes) {
      if (!stroke.points || stroke.points.length === 0) continue;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = stroke.color || '#ef4444';
      ctx.globalAlpha = stroke.isHighlighter ? 0.35 : 0.95;
      ctx.lineWidth = (stroke.width || 3) * (overlay.width / 620);
      ctx.beginPath();
      const first = stroke.points[0];
      ctx.moveTo(first.x * overlay.width, first.y * overlay.height);
      if (stroke.points.length === 1) {
        ctx.lineTo(first.x * overlay.width + 0.5, first.y * overlay.height + 0.5);
      } else {
        for (let i = 1; i < stroke.points.length; i++) {
          ctx.lineTo(stroke.points[i].x * overlay.width, stroke.points[i].y * overlay.height);
        }
      }
      ctx.stroke();
      ctx.restore();
    }
  }, [annotations, draftStroke, activePage, canvasAspect]);

  const getNormalizedPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const y = Math.min(1, Math.max(0, (e.clientY - rect.top) / Math.max(1, rect.height)));
    return { x, y };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isPresenter || tool === 'cursor') return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const pt = getNormalizedPoint(e);

    if (tool === 'laser') {
      isDrawingRef.current = true;
      onLaserMove?.({ x: pt.x, y: pt.y, page: activePage, active: true, updatedAt: Date.now() });
      return;
    }

    if (tool === 'eraser') {
      const remaining = (annotations || []).filter(stroke => {
        if (stroke.page !== activePage) return true;
        return !stroke.points.some(p => Math.hypot(p.x - pt.x, p.y - pt.y) < 0.04);
      });
      if (remaining.length !== (annotations || []).length) {
        onAnnotationsChange?.(remaining);
      }
      return;
    }

    isDrawingRef.current = true;
    setDraftStroke({
      id: `st-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      page: activePage,
      color: strokeColor,
      width: tool === 'highlighter' ? 14 : 3,
      isHighlighter: tool === 'highlighter',
      points: [pt]
    });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isPresenter || !isDrawingRef.current) return;
    const pt = getNormalizedPoint(e);

    if (tool === 'laser') {
      const now = Date.now();
      if (now - lastLaserSentRef.current >= 160) {
        lastLaserSentRef.current = now;
        onLaserMove?.({ x: pt.x, y: pt.y, page: activePage, active: true, updatedAt: now });
      }
      return;
    }

    if (draftStroke) {
      setDraftStroke(prev => (prev ? { ...prev, points: [...prev.points, pt] } : null));
    }
  };

  const handlePointerUp = () => {
    if (!isPresenter || !isDrawingRef.current) return;
    isDrawingRef.current = false;

    if (tool === 'laser') {
      onLaserMove?.(null);
      return;
    }

    if (draftStroke && draftStroke.points.length > 0) {
      const next = [...(annotations || []), draftStroke];
      setDraftStroke(null);
      onAnnotationsChange?.(next);
    } else {
      setDraftStroke(null);
    }
  };

  const goToPage = (target: number) => {
    const clamped = Math.min(effectiveTotalPages, Math.max(1, target));
    if (isPresenter) {
      onPageChange?.(clamped);
    } else {
      if (followTeacher && onToggleFollowTeacher) {
        onToggleFollowTeacher(false);
      }
      setLocalPage(clamped);
    }
  };

  const pageAnnotationCount = (annotations || []).filter(a => a.page === activePage).length;
  const isLaserVisible = Boolean(
    laserPointer?.active &&
    laserPointer.page === activePage &&
    Date.now() - (laserPointer.updatedAt || 0) < 12000
  );

  return (
    <div className="flex flex-col h-full bg-slate-900 text-white rounded-2xl overflow-hidden border border-slate-800">
      {/* Top Toolbar: Page Sync, Zoom, Follow Teacher & Download */}
      <div className="px-3 py-2 bg-slate-950/90 border-b border-slate-800 flex items-center justify-between gap-2 text-xs flex-wrap">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            id="btn-live-pdf-prev"
            disabled={activePage <= 1}
            onClick={() => goToPage(activePage - 1)}
            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-35 font-bold flex items-center gap-1 cursor-pointer transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Prev</span>
          </button>

          <span className="font-mono px-2.5 py-1 rounded-lg bg-slate-900 text-blue-400 font-bold border border-slate-800">
            Page {activePage} / {effectiveTotalPages}
          </span>

          <button
            type="button"
            id="btn-live-pdf-next"
            disabled={activePage >= effectiveTotalPages}
            onClick={() => goToPage(activePage + 1)}
            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-35 font-bold flex items-center gap-1 cursor-pointer transition-colors"
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>

          {!isPresenter && (
            <button
              type="button"
              id="btn-follow-teacher-pdf"
              onClick={() => {
                const nextFollow = !followTeacher;
                onToggleFollowTeacher?.(nextFollow);
                if (nextFollow) setLocalPage(currentPage);
              }}
              className={`ml-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer border ${
                followTeacher
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                  : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
              }`}
              title="Toggle Auto-Sync with Teacher's Current Page"
            >
              <Radio className={`w-3 h-3 ${followTeacher ? 'animate-pulse text-emerald-400' : ''}`} />
              <span>{followTeacher ? 'Synced to Teacher' : `Sync to Live (P${currentPage})`}</span>
            </button>
          )}
        </div>

        {/* Zoom + Download Controls */}
        <div className="flex items-center gap-1.5 ml-auto">
          <button
            type="button"
            onClick={() => setScale(prev => Math.max(0.65, Number((prev - 0.15).toFixed(2))))}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 cursor-pointer"
            title="Zoom Out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono text-[11px] font-bold text-slate-300 min-w-[38px] text-center">
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setScale(prev => Math.min(1.8, Number((prev + 0.15).toFixed(2))))}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 cursor-pointer"
            title="Zoom In"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setScale(1.0)}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 cursor-pointer"
            title="Reset Zoom"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          {!isPresenter && allowDownload && onSaveOffline && (
            <button
              type="button"
              onClick={onSaveOffline}
              disabled={isOfflineSaved}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                isOfflineSaved
                  ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white'
              }`}
            >
              {isOfflineSaved ? <Check className="w-3 h-3" /> : <DownloadCloud className="w-3 h-3" />}
              <span className="hidden sm:inline">{isOfflineSaved ? 'Saved' : 'Save Offline'}</span>
            </button>
          )}

          {!isPresenter && allowDownload && onDownload && (
            <button
              type="button"
              onClick={onDownload}
              className="px-2.5 py-1.5 rounded-lg bg-[#0066FF] hover:bg-blue-600 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-3 h-3" />
              <span className="hidden sm:inline">Download</span>
            </button>
          )}
        </div>
      </div>

      {/* Teacher Interactive Annotation & Laser Bar */}
      {isPresenter && !driveEmbedUrl && (
        <div className="px-3 py-1.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-2 flex-wrap text-xs">
          <div className="flex items-center gap-1 flex-wrap">
            {[
              { id: 'cursor' as PresenterTool, label: 'Pan', icon: MousePointer },
              { id: 'laser' as PresenterTool, label: 'Laser', icon: Radio },
              { id: 'pen' as PresenterTool, label: 'Pen', icon: PenTool },
              { id: 'highlighter' as PresenterTool, label: 'Highlight', icon: Highlighter },
              { id: 'eraser' as PresenterTool, label: 'Erase', icon: Eraser }
            ].map(item => {
              const Icon = item.icon;
              const active = tool === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTool(item.id)}
                  className={`px-2.5 py-1 rounded-lg font-bold text-[11px] flex items-center gap-1 cursor-pointer transition-all ${
                    active
                      ? 'bg-[#0066FF] text-white shadow-xs'
                      : 'bg-slate-800 text-slate-300 hover:text-white'
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  <span>{item.label}</span>
                </button>
              );
            })}

            <div className="flex items-center gap-1 ml-2 pl-2 border-l border-slate-800">
              {COLORS.map(c => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setStrokeColor(c.hex)}
                  aria-label={`Color ${c.label}`}
                  className={`w-5 h-5 rounded-full border-2 cursor-pointer transition-transform ${
                    strokeColor === c.hex ? 'border-white scale-110' : 'border-slate-700 opacity-75'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={pageAnnotationCount === 0}
              onClick={() => {
                const idx = [...(annotations || [])].reverse().findIndex(a => a.page === activePage);
                if (idx === -1) return;
                const realIdx = (annotations || []).length - 1 - idx;
                onAnnotationsChange?.((annotations || []).filter((_, i) => i !== realIdx));
              }}
              className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
            >
              <Undo2 className="w-3 h-3" />
              <span>Undo</span>
            </button>
            <button
              type="button"
              disabled={pageAnnotationCount === 0}
              onClick={() => {
                onAnnotationsChange?.((annotations || []).filter(a => a.page !== activePage));
              }}
              className="px-2 py-1 rounded-lg bg-rose-950/60 hover:bg-rose-900/60 disabled:opacity-35 text-rose-300 text-[11px] font-bold flex items-center gap-1 cursor-pointer border border-rose-800/50"
            >
              <Trash2 className="w-3 h-3" />
              <span>Clear Page</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Viewport */}
      <div className="flex-1 overflow-auto p-2 sm:p-4 bg-slate-950 flex justify-center items-start">
        {driveEmbedUrl ? (
          <div className="w-full h-full min-h-[420px] flex flex-col gap-2">
            <div className="flex items-center justify-between bg-slate-900 px-3 py-2 rounded-xl border border-slate-800 text-[11px] text-slate-300">
              <span>Google Drive Live PDF Preview</span>
              <a
                href={rawUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-400 hover:underline font-bold flex items-center gap-1"
              >
                <span>Open Full PDF</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <iframe
              src={driveEmbedUrl}
              title={title}
              className="w-full flex-1 min-h-[400px] rounded-xl border border-slate-800 bg-white"
              allow="autoplay; fullscreen"
            />
          </div>
        ) : loading ? (
          <div className="py-20 text-center text-slate-400 space-y-2">
            <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs font-medium">Loading Live PDF pages...</p>
          </div>
        ) : (
          <div
            className="relative mx-auto w-full select-none"
            style={{
              maxWidth: `${Math.round(620 * scale)}px`,
              aspectRatio: `${canvasAspect.w} / ${canvasAspect.h}`
            }}
          >
            <canvas
              ref={pdfCanvasRef}
              className="w-full h-full rounded-xl shadow-2xl bg-white block"
            />
            <canvas
              ref={overlayCanvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
              style={{ touchAction: isPresenter && tool !== 'cursor' ? 'none' : 'auto' }}
              className={`absolute inset-0 w-full h-full rounded-xl ${
                isPresenter && tool !== 'cursor' ? 'pointer-events-auto cursor-crosshair' : 'pointer-events-none'
              }`}
            />

            {/* Live Laser Pointer Dot */}
            {isLaserVisible && laserPointer && (
              <div
                className="absolute pointer-events-none -translate-x-1/2 -translate-y-1/2 z-20 flex items-center gap-1"
                style={{
                  left: `${laserPointer.x * 100}%`,
                  top: `${laserPointer.y * 100}%`
                }}
              >
                <span className="w-4 h-4 rounded-full bg-red-500 ring-4 ring-red-400/50 shadow-[0_0_16px_4px_rgba(239,68,68,0.9)] animate-pulse" />
                <span className="px-1.5 py-0.5 rounded bg-red-600 text-white text-[9px] font-black shadow-md">
                  Teacher
                </span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
