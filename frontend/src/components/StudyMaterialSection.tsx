import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { StudyMaterial, MaterialCategory } from '../types';
import {
  FileText,
  Download,
  Eye,
  Search,
  Filter,
  BookOpen,
  Sparkles,
  CheckCircle,
  FileCheck,
  HelpCircle,
  Clock,
  Layers,
  ArrowDownToLine,
  Radio
} from 'lucide-react';
import { AdBanner } from './ads/AdBanner';

export const StudyMaterialSection: React.FC = () => {
  const { studyMaterials, liveClasses, setSelectedDocForPreview, setSelectedLiveClassForRoom, showToast, isInitialSyncLoading } = useApp();
  const livePdfSessions = (liveClasses || []).filter(c => c.status === 'live' && c.livePdf?.hasPdf);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedClass, setSelectedClass] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const categories = React.useMemo(() => {
    const presets: { id: string; label: string; icon: React.FC<{ className?: string }> }[] = [
      { id: 'all', label: 'All Resources', icon: Layers },
      { id: 'pdf_notes', label: 'PDF Notes', icon: FileText },
      { id: 'formulas', label: 'Formula Books', icon: FileCheck },
      { id: 'cheat_sheets', label: 'Cheat Sheets', icon: BookOpen },
      { id: 'worksheets', label: 'Worksheets', icon: HelpCircle },
      { id: 'pyq', label: 'Past Papers', icon: Clock }
    ];
    const seen = new Set(presets.map(p => p.id.toLowerCase()));
    const extras: { id: string; label: string; icon: React.FC<{ className?: string }> }[] = [];
    (studyMaterials || []).forEach(m => {
      const cat = (m?.category || '').trim();
      if (cat && !seen.has(cat.toLowerCase())) {
        seen.add(cat.toLowerCase());
        extras.push({ id: cat, label: cat.replace(/_/g, ' '), icon: FileText });
      }
    });
    return [...presets, ...extras];
  }, [studyMaterials]);

  const classFilters = React.useMemo(() => {
    const base = ['all', 'Class 8', 'Class 9', 'Class 10', 'Class 12', 'Computer / DCA', 'English Speaking'];
    const seen = new Set(base.map(c => c.toLowerCase()));
    const extras: string[] = [];
    (studyMaterials || []).forEach(m => {
      const cls = (m?.targetClass || '').trim();
      if (cls && !seen.has(cls.toLowerCase())) {
        seen.add(cls.toLowerCase());
        extras.push(cls);
      }
    });
    return [...base, ...extras];
  }, [studyMaterials]);

  const uniqueMaterials = React.useMemo(() => {
    const seenIds = new Set<string>();
    const seenTitles = new Set<string>();
    const result: typeof studyMaterials = [];
    for (const mat of studyMaterials) {
      if (!mat) continue;
      const cleanId = (mat.id || '').trim();
      const normTitle = (mat.title || '').trim().toLowerCase().replace(/\s+/g, ' ');
      if (!normTitle) continue;
      if ((cleanId && seenIds.has(cleanId)) || seenTitles.has(normTitle)) continue;
      if (cleanId) seenIds.add(cleanId);
      seenTitles.add(normTitle);
      result.push(mat);
    }
    return result;
  }, [studyMaterials]);

  const filteredMaterials = uniqueMaterials.filter(mat => {
    if (!mat) return false;
    const matchesCat = selectedCategory === 'all' || mat.category === selectedCategory;
    const matchesClass = selectedClass === 'all' || (mat.targetClass || '').toLowerCase().includes(selectedClass.toLowerCase());
    const q = (searchQuery || '').toLowerCase();
    const matchesSearch = !q || (
      (mat.title || '').toLowerCase().includes(q) ||
      (mat.subject || '').toLowerCase().includes(q) ||
      (mat.chapter || '').toLowerCase().includes(q)
    );
    return matchesCat && matchesClass && matchesSearch;
  });

  const handleDownload = (mat: StudyMaterial) => {
    showToast(`Downloading: ${mat.title}`, 'success');
    
    const rawUrl = mat.downloadUrl || mat.googleDriveUrl;
    if (rawUrl && rawUrl !== '#' && rawUrl.trim() !== '') {
      const match = rawUrl.match(/\/d\/([a-zA-Z0-9_-]+)/) || rawUrl.match(/id=([a-zA-Z0-9_-]+)/);
      const directUrl = match ? `https://drive.google.com/uc?export=download&id=${match[1]}` : rawUrl;
      
      const link = document.createElement('a');
      link.href = directUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.setAttribute('download', mat.title);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return;
    }

    // If no external URL attached, open preview modal
    setSelectedDocForPreview(mat);
  };

  return (
    <section id="study-material-section" className="py-16 sm:py-20 px-3 sm:px-6 lg:px-8 bg-[#F8FAFC] relative overflow-hidden">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-50 text-[#0066FF] border border-blue-200 text-xs font-black uppercase tracking-wider shadow-xs">
            <FileText className="w-3.5 h-3.5" />
            <span>Digital Study Material & PDF Vault</span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Free Revision <span className="text-[#0066FF]">Notes & Handbooks</span>
          </h2>
          <p className="text-slate-600 text-xs sm:text-base leading-relaxed font-medium">
            Download verified formula sheets, handwritten notes, sample question banks, and computer shortcut cards.
          </p>
        </div>

        {/* Live Class PDF Active Strip */}
        {livePdfSessions.length > 0 && (
          <div className="mb-6 bg-gradient-to-r from-rose-50 via-white to-blue-50 border border-rose-200 rounded-2xl p-4 sm:p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <Radio className="w-4 h-4 text-rose-600 animate-pulse" />
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider">Live Class PDF Active Right Now</h3>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {livePdfSessions.map(s => (
                <div key={s.id} className="bg-white rounded-xl border border-slate-200 p-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 mb-1">
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${s.status === 'live' ? 'bg-rose-600 text-white' : 'bg-amber-100 text-amber-800'}`}>
                        {s.status === 'live' ? 'LIVE' : 'SCHEDULED'}
                      </span>
                      <span className="text-[10px] font-bold text-blue-700">
                        Page {s.livePdf?.currentPage || 1}/{s.livePdf?.totalPages || 1}
                      </span>
                    </div>
                    <p className="font-bold text-slate-900 text-xs truncate">{s.livePdf?.title || s.title}</p>
                    <p className="text-[11px] text-slate-500 truncate">{s.teacherName} - {s.subject}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedLiveClassForRoom(s)}
                    className="px-3 py-2 rounded-lg bg-[#0066FF] hover:bg-blue-700 text-white text-[11px] font-bold whitespace-nowrap cursor-pointer shrink-0"
                  >
                    Open Live Classroom
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Dynamic Study Vault Advertisement Banner */}
        <AdBanner placement="study_vault" />

        {/* Search & Class Filter Bar */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-white p-4 rounded-3xl border border-slate-200 shadow-card-clean">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by topic, chapter, subject..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#0066FF]"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-1 md:pb-0 scrollbar-none">
            {classFilters.map(cls => (
              <button
                key={cls}
                onClick={() => setSelectedClass(cls)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                  selectedClass === cls
                    ? 'bg-[#0066FF] text-white shadow-sm'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {cls === 'all' ? 'All Classes' : cls}
              </button>
            ))}
          </div>
        </div>

        {/* Category Filter Pills (Presets + Admin Custom Categories) */}
        <div className="flex flex-wrap items-center gap-2">
          {categories.map(cat => {
            const Icon = cat.icon;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer border ${
                  selectedCategory === cat.id
                    ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-[#0066FF]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* Skeleton Shimmer Loaders on Reload */}
        {isInitialSyncLoading && filteredMaterials.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map(n => (
              <div key={n} className="bg-white border border-slate-200/90 rounded-3xl p-5 sm:p-6 shadow-card-clean space-y-4">
                <div className="flex justify-between items-center">
                  <div className="w-16 h-4 rounded-full skeleton-shimmer" />
                  <div className="w-20 h-3 rounded skeleton-shimmer" />
                </div>
                <div className="h-5 rounded skeleton-shimmer w-4/5" />
                <div className="space-y-1.5">
                  <div className="h-3 rounded skeleton-shimmer w-full" />
                  <div className="h-3 rounded skeleton-shimmer w-2/3" />
                </div>
                <div className="pt-3 border-t border-slate-100 flex justify-between">
                  <div className="w-20 h-7 rounded-full skeleton-shimmer" />
                  <div className="w-24 h-7 rounded-full skeleton-shimmer" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredMaterials.map((mat) => (
            <div
              key={mat.id}
              className="bg-white border border-slate-200/90 rounded-3xl p-5 sm:p-6 shadow-card-clean hover:shadow-learner-lg transition-all duration-300 transform hover:-translate-y-1 flex flex-col justify-between space-y-4 group"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded-full bg-blue-50 text-[#0066FF] text-[10px] font-black uppercase border border-blue-100">
                    {mat.targetClass}
                  </span>
                  <span className="text-[11px] text-slate-400 font-mono">
                    {mat.pages} Pages • PDF
                  </span>
                </div>

                <h3 className="text-base font-black text-slate-900 group-hover:text-[#0066FF] transition-colors leading-snug">
                  {mat.title}
                </h3>

                <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed font-medium">
                  {mat.previewContent || 'Comprehensive theory, derivations, and board examination highlights.'}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                <button
                  onClick={() => setSelectedDocForPreview(mat)}
                  className="px-3.5 py-2 rounded-full bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5 text-[#0066FF]" />
                  <span>Preview</span>
                </button>

                <button
                  onClick={() => handleDownload(mat)}
                  className="px-4 py-2 rounded-full bg-[#0066FF] hover:bg-blue-700 text-white text-xs font-black uppercase tracking-wider flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

        {filteredMaterials.length === 0 && (
          <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 text-slate-500 text-xs font-medium">
            No study materials found matching the selected filters.
          </div>
        )}

      </div>
    </section>
  );
};
