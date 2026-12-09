import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { StudyMaterial, MaterialCategory } from '../../types';
import { FileText, Plus, Trash2, Download, Eye, Layers, HardDrive, CheckCircle2, Sparkles, ExternalLink } from 'lucide-react';
import { CategoryField } from '../common/CategoryField';

const PDF_CATEGORY_PRESETS = [
  { value: 'pdf_notes', label: 'PDF Notes' },
  { value: 'formulas', label: 'Formula Books' },
  { value: 'cheat_sheets', label: 'Cheat Sheets' },
  { value: 'worksheets', label: 'Worksheets' },
  { value: 'pyq', label: 'Past Papers (PYQ)' },
  { value: 'important_questions', label: 'Important Questions' }
];

const PDF_CLASS_PRESETS = [
  'Class 1–5',
  'Class 6–8',
  'Class 9',
  'Class 10',
  'Class 11',
  'Class 12',
  'Computer / DCA',
  'Spoken English'
];

export const BooksPdfManager: React.FC = () => {
  const { studyMaterials, addStudyMaterial, deleteStudyMaterial, showToast } = useApp();
  const [isAdding, setIsAdding] = useState(false);
  const [googleDriveFolder, setGoogleDriveFolder] = useState<string>(
    localStorage.getItem('lcc_google_drive_folder') || 'https://drive.google.com/drive/folders/1aBcDeFgHiJkLmNoPqRsTuVwXyZ'
  );
  const [isEditingDriveFolder, setIsEditingDriveFolder] = useState(false);

  const [newPdf, setNewPdf] = useState<Partial<StudyMaterial>>({
    title: '',
    category: 'pdf_notes',
    targetClass: 'Class 10',
    subject: 'Science',
    chapter: 'Chapter 1',
    pages: 15,
    downloadUrl: '',
    googleDriveUrl: '',
    isGoogleDrive: false,
    isPremium: false,
    previewContent: 'Comprehensive theoretical notes, formula derivations, and board sample questions.'
  });

  // Convert Google Drive share link to clean direct download and preview links
  const processDriveLink = (url: string) => {
    if (url.startsWith('data:application/pdf')) {
      return {
        isDrive: false,
        downloadUrl: url,
        previewUrl: url
      };
    }
    const fileIdMatch = url.match(/\/d\/([a-zA-Z0-9_-]+)/) || url.match(/id=([a-zA-Z0-9_-]+)/);
    if (fileIdMatch) {
      const fileId = fileIdMatch[1];
      return {
        isDrive: true,
        downloadUrl: `https://drive.google.com/uc?export=download&id=${fileId}`,
        previewUrl: `https://drive.google.com/file/d/${fileId}/preview`
      };
    }
    return {
      isDrive: false,
      downloadUrl: url,
      previewUrl: url
    };
  };

  const handleSaveDriveFolder = () => {
    localStorage.setItem('lcc_google_drive_folder', googleDriveFolder);
    setIsEditingDriveFolder(false);
    showToast('Master Google Drive Cloud Storage synced!', 'success');
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPdf.title || !newPdf.subject) {
      showToast('Please provide PDF title and subject.', 'warning');
      return;
    }
    const rawPdfSource = (newPdf.googleDriveUrl || newPdf.downloadUrl || '').trim();
    if (!rawPdfSource) {
      showToast('Please upload a PDF file or paste a Google Drive / PDF link.', 'warning');
      return;
    }

    const { isDrive, downloadUrl } = processDriveLink(rawPdfSource);

    await addStudyMaterial({
      title: newPdf.title,
      category: newPdf.category as MaterialCategory,
      targetClass: newPdf.targetClass || 'Class 10',
      subject: newPdf.subject,
      chapter: newPdf.chapter || 'Chapter 1',
      pages: Number(newPdf.pages) || 15,
      downloadUrl: downloadUrl,
      googleDriveUrl: newPdf.googleDriveUrl,
      isGoogleDrive: isDrive,
      isPremium: Boolean(newPdf.isPremium),
      fileType: 'pdf',
      previewContent: newPdf.previewContent || 'Comprehensive theory and questions.'
    } as StudyMaterial);

    setIsAdding(false);
    setNewPdf({
      title: '',
      category: 'pdf_notes',
      targetClass: 'Class 10',
      subject: 'Science',
      chapter: 'Chapter 1',
      pages: 15,
      downloadUrl: '',
      googleDriveUrl: '',
      isGoogleDrive: false,
      isPremium: false,
      previewContent: 'Comprehensive theoretical notes and board sample questions.'
    });
    showToast('Study PDF published & linked successfully!', 'success');
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-white">Books & PDF Study Vault</h2>
          <p className="text-xs text-slate-400">Manage downloadable notes with direct Google Drive cloud storage integration.</p>
        </div>

        <button
          onClick={() => setIsAdding(!isAdding)}
          className="px-5 py-2.5 rounded-xl bg-[#0066FF] hover:bg-blue-600 text-white text-xs font-black uppercase tracking-wider flex items-center gap-2 shadow-lg cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{isAdding ? 'Cancel' : 'Upload / Link Study PDF'}</span>
        </button>
      </div>

      {/* Google Drive Master Cloud Folder Card */}
      <div className="bg-slate-950 border border-slate-800 rounded-3xl p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center shrink-0">
            <HardDrive className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-black text-white">Google Drive Cloud Storage Attached</h3>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-mono font-bold">
                SYNCED
              </span>
            </div>
            <p className="text-xs text-slate-400">
              PDFs and study notes linked to Google Drive are automatically resolved into high-speed direct download links for students.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          {isEditingDriveFolder ? (
            <div className="flex items-center gap-2 w-full">
              <input
                type="text"
                value={googleDriveFolder}
                onChange={e => setGoogleDriveFolder(e.target.value)}
                placeholder="Paste Google Drive Folder link"
                className="px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white w-full md:w-64 focus:outline-none focus:border-[#0066FF]"
              />
              <button
                onClick={handleSaveDriveFolder}
                className="px-3 py-1.5 bg-emerald-600 text-white text-xs font-bold rounded-xl"
              >
                Save
              </button>
            </div>
          ) : (
            <button
              onClick={() => setIsEditingDriveFolder(true)}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-300 cursor-pointer"
            >
              Configure Drive Link
            </button>
          )}
        </div>
      </div>

      {isAdding && (
        <form onSubmit={handleAdd} className="bg-slate-950 border border-slate-800 rounded-3xl p-6 space-y-4 animate-in fade-in duration-150">
          <h3 className="text-sm font-black text-amber-400 uppercase tracking-wider">Add Study PDF (Google Drive or Direct URL)</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1">Module Title *</label>
              <input
                type="text"
                required
                placeholder="e.g. Class 10 Science Formula Handbook"
                value={newPdf.title}
                onChange={e => setNewPdf({ ...newPdf, title: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-[#0066FF]"
              />
            </div>

            <CategoryField
              label="Target Class / Batch *"
              required
              value={newPdf.targetClass || ''}
              onChange={val => setNewPdf({ ...newPdf, targetClass: val })}
              options={[
                ...PDF_CLASS_PRESETS,
                ...studyMaterials.map(m => m.targetClass).filter(Boolean)
              ]}
              placeholder="Select class or type custom (e.g. Class 7 / NEET)..."
              showChips={false}
            />

            <CategoryField
              label="Material Category *"
              required
              value={newPdf.category || 'pdf_notes'}
              onChange={val => setNewPdf({ ...newPdf, category: val as MaterialCategory })}
              options={[
                ...PDF_CATEGORY_PRESETS,
                ...studyMaterials.map(m => m.category).filter(Boolean)
              ]}
              placeholder="Select preset or create new category..."
            />

            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1">Subject *</label>
              <input
                type="text"
                required
                placeholder="e.g. Physics / Mathematics / Tally"
                value={newPdf.subject}
                onChange={e => setNewPdf({ ...newPdf, subject: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-[#0066FF]"
              />
            </div>

            <div className="md:col-span-2 space-y-2">
              <label className="text-xs font-bold text-slate-300 block">
                Upload PDF File (Phone/PC) or Provide Online Link *
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={e => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = () => {
                        setNewPdf({
                          ...newPdf,
                          downloadUrl: reader.result as string,
                          fileType: 'pdf',
                          title: newPdf.title || file.name.replace(/\.[^/.]+$/, "")
                        });
                        showToast(`PDF "${file.name}" ready to publish!`, 'info');
                      };
                      reader.readAsDataURL(file);
                    }
                  }}
                  className="w-full px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-xl text-xs text-slate-300 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[11px] file:font-bold file:bg-[#0066FF] file:text-white cursor-pointer"
                />
                <input
                  type="text"
                  placeholder="Or paste Google Drive link / Web PDF URL"
                  value={newPdf.googleDriveUrl || (newPdf.downloadUrl?.startsWith('data:') ? '' : newPdf.downloadUrl)}
                  onChange={e => setNewPdf({ ...newPdf, googleDriveUrl: e.target.value, downloadUrl: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-[#0066FF]"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1">Estimated Pages</label>
              <input
                type="number"
                value={newPdf.pages}
                onChange={e => setNewPdf({ ...newPdf, pages: Number(e.target.value) })}
                className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-[#0066FF]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="submit"
              className="px-6 py-2 rounded-xl bg-emerald-600 text-white text-xs font-black uppercase tracking-wider"
            >
              Publish to Vault
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {studyMaterials.map(mat => (
          <div key={mat.id} className="bg-slate-950 border border-slate-800 rounded-3xl p-5 flex flex-col justify-between space-y-3 shadow-lg">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-400 text-[10px] font-black uppercase">
                  {mat.targetClass}
                </span>
                <span className="text-[10px] text-slate-400 font-mono">{mat.pages} Pages</span>
              </div>
              <h4 className="text-sm font-black text-white">{mat.title}</h4>
              <p className="text-xs text-slate-400 line-clamp-2">{mat.previewContent}</p>
            </div>

            <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-emerald-400 font-mono">📥 {mat.downloadsCount || 0} Downloads</span>
                {mat.isGoogleDrive && (
                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 text-[9px] font-bold">
                    DRIVE
                  </span>
                )}
              </div>
              <button
                onClick={() => deleteStudyMaterial(mat.id)}
                className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/10 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
