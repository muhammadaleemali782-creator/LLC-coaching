import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { SyllabusChapter, SyllabusItem } from '../../types';
import { Plus, Edit3, Trash2, BookOpen, Save, X } from 'lucide-react';
import { CategoryField } from '../common/CategoryField';

const DEFAULT_CLASSES = [
  'Class 1–5',
  'Class 6–8',
  'Class 8',
  'Class 9',
  'Class 10',
  'Class 11',
  'Class 12',
  'Computer / DCA',
  'English Speaking'
];

const DEFAULT_SUBJECTS = [
  'Mathematics',
  'Science',
  'Physics',
  'Chemistry',
  'Biology',
  'English Grammar',
  'Computer / Tally Prime',
  'Social Science'
];

const DEFAULT_BOARDS = [
  'CBSE & State Board',
  'UP Board',
  'CBSE Board',
  'NIOS / Certification',
  'Competition Foundation'
];

export const SyllabusManager: React.FC = () => {
  const { syllabuses, addSyllabus, updateSyllabus, deleteSyllabus, showToast } = useApp();
  const [isAdding, setIsAdding] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editingSyllabus, setEditingSyllabus] = useState<SyllabusItem | null>(null);

  const [newSyllabus, setNewSyllabus] = useState<Partial<SyllabusItem>>({
    targetClass: 'Class 10',
    subject: 'Science',
    examBoard: 'CBSE & State Board',
    totalMarks: 100,
    academicYear: '2026-2027',
    pdfUrl: '#'
  });

  const [newChapterName, setNewChapterName] = useState('');
  const [newChapterWeightage, setNewChapterWeightage] = useState('6 Marks');
  const [newChapterHours, setNewChapterHours] = useState(10);
  const [newChapterSubtopics, setNewChapterSubtopics] = useState('Types of Reactions, Balancing Equations');

  const classOptions = useMemo(
    () => [...DEFAULT_CLASSES, ...(syllabuses || []).map(s => s.targetClass).filter(Boolean)],
    [syllabuses]
  );
  const subjectOptions = useMemo(
    () => [...DEFAULT_SUBJECTS, ...(syllabuses || []).map(s => s.subject).filter(Boolean)],
    [syllabuses]
  );
  const boardOptions = useMemo(
    () => [...DEFAULT_BOARDS, ...(syllabuses || []).map(s => s.examBoard).filter(Boolean)],
    [syllabuses]
  );

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSyllabus.targetClass?.trim() || !newSyllabus.subject?.trim()) {
      showToast('Target class / category and subject are required.', 'warning');
      return;
    }

    setIsSaving(true);
    try {
      const item: Omit<SyllabusItem, 'id'> & { id?: string } = {
        id: `syl-${Date.now()}`,
        targetClass: newSyllabus.targetClass.trim(),
        subject: newSyllabus.subject.trim(),
        examBoard: (newSyllabus.examBoard || 'CBSE & State Board').trim(),
        totalMarks: Number(newSyllabus.totalMarks) || 100,
        academicYear: (newSyllabus.academicYear || '2026-2027').trim(),
        pdfUrl: newSyllabus.pdfUrl || '#',
        chapters: [
          {
            name: newChapterName.trim() || 'Chapter 1: Fundamentals',
            subtopics: newChapterSubtopics
              ? newChapterSubtopics.split(',').map(s => s.trim()).filter(Boolean)
              : ['Core Concepts'],
            weightage: newChapterWeightage.trim() || '6 Marks',
            estimatedHours: Number(newChapterHours) || 10
          }
        ]
      };

      await addSyllabus(item);
      setIsAdding(false);
      setNewChapterName('');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSyllabus) return;
    if (!editingSyllabus.targetClass?.trim() || !editingSyllabus.subject?.trim()) {
      showToast('Target class and subject cannot be empty.', 'warning');
      return;
    }
    setIsSaving(true);
    try {
      await updateSyllabus({
        ...editingSyllabus,
        targetClass: editingSyllabus.targetClass.trim(),
        subject: editingSyllabus.subject.trim(),
        examBoard: (editingSyllabus.examBoard || 'CBSE & State Board').trim(),
        academicYear: (editingSyllabus.academicYear || '2026-2027').trim(),
        totalMarks: Number(editingSyllabus.totalMarks) || 100
      });
      setEditingSyllabus(null);
    } finally {
      setIsSaving(false);
    }
  };

  const updateChapterField = (idx: number, patch: Partial<SyllabusChapter>) => {
    if (!editingSyllabus) return;
    const nextChapters = (editingSyllabus.chapters || []).map((ch, i) =>
      i === idx ? { ...ch, ...patch } : ch
    );
    setEditingSyllabus({ ...editingSyllabus, chapters: nextChapters });
  };

  const addEditChapter = () => {
    if (!editingSyllabus) return;
    const nextChapters: SyllabusChapter[] = [
      ...(editingSyllabus.chapters || []),
      {
        name: `Unit ${(editingSyllabus.chapters || []).length + 1}: New Chapter`,
        subtopics: ['Core Topic'],
        weightage: '8 Marks',
        estimatedHours: 8
      }
    ];
    setEditingSyllabus({ ...editingSyllabus, chapters: nextChapters });
  };

  const removeEditChapter = (idx: number) => {
    if (!editingSyllabus) return;
    setEditingSyllabus({
      ...editingSyllabus,
      chapters: (editingSyllabus.chapters || []).filter((_, i) => i !== idx)
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-white flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-emerald-400" />
            <span>Syllabus &amp; Marks Weightage Manager</span>
          </h2>
          <p className="text-xs text-slate-400">
            Create, edit chapters/marks weightage, or add custom classes &amp; subjects synced live to MongoDB.
          </p>
        </div>

        <button
          type="button"
          id="btn-add-syllabus-toggle"
          onClick={() => setIsAdding(!isAdding)}
          className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black uppercase tracking-wider flex items-center gap-2 shadow-lg cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{isAdding ? 'Cancel' : 'Add Syllabus Curriculum'}</span>
        </button>
      </div>

      {/* Add Form */}
      {isAdding && (
        <form onSubmit={handleAdd} className="bg-slate-950 border border-slate-800 rounded-3xl p-6 space-y-4 animate-in fade-in duration-150">
          <h3 className="text-sm font-black text-emerald-400 uppercase tracking-wider">Create Syllabus Module</h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <CategoryField
              label="Target Class / Category *"
              required
              value={newSyllabus.targetClass || ''}
              onChange={val => setNewSyllabus({ ...newSyllabus, targetClass: val })}
              options={classOptions}
              placeholder="Select class or type custom category..."
              accentClass="focus:border-emerald-500"
            />

            <CategoryField
              label="Subject *"
              required
              value={newSyllabus.subject || ''}
              onChange={val => setNewSyllabus({ ...newSyllabus, subject: val })}
              options={subjectOptions}
              placeholder="e.g. Physics, Mathematics, or custom..."
              accentClass="focus:border-emerald-500"
            />

            <CategoryField
              label="Exam Board"
              value={newSyllabus.examBoard || ''}
              onChange={val => setNewSyllabus({ ...newSyllabus, examBoard: val })}
              options={boardOptions}
              placeholder="e.g. CBSE / UP Board / Custom..."
              accentClass="focus:border-emerald-500"
              showChips={false}
            />

            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1">Total Marks</label>
              <input
                type="number"
                value={newSyllabus.totalMarks ?? 100}
                onChange={e => setNewSyllabus({ ...newSyllabus, totalMarks: Number(e.target.value) })}
                className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1">Academic Year</label>
              <input
                type="text"
                value={newSyllabus.academicYear || '2026-2027'}
                onChange={e => setNewSyllabus({ ...newSyllabus, academicYear: e.target.value })}
                className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1">Estimated Hours</label>
              <input
                type="number"
                value={newChapterHours}
                onChange={e => setNewChapterHours(Number(e.target.value))}
                className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-xs font-bold text-slate-300 block mb-1">First Chapter Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Chemical Reactions and Equations"
                value={newChapterName}
                onChange={e => setNewChapterName(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1">Marks Weightage</label>
              <input
                type="text"
                placeholder="e.g. 6 Marks / 12 Marks"
                value={newChapterWeightage}
                onChange={e => setNewChapterWeightage(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="text-xs font-bold text-slate-300 block mb-1">Key Focus Concepts (Comma separated)</label>
              <input
                type="text"
                placeholder="e.g. Types of Reactions, Balancing Equations, Corrosion & Rancidity"
                value={newChapterSubtopics}
                onChange={e => setNewChapterSubtopics(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={isSaving}
              className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black uppercase tracking-wider shadow-md cursor-pointer disabled:opacity-50"
            >
              {isSaving ? 'Publishing...' : 'Publish Syllabus'}
            </button>
          </div>
        </form>
      )}

      {/* Grid of Syllabuses */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {(syllabuses || []).map(s => (
          <div key={s.id} className="bg-slate-950 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-xl flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-black uppercase">
                  {s.targetClass} • {s.subject}
                </span>
                <span className="text-xs text-slate-400 font-mono">
                  {s.examBoard || 'CBSE & State Board'} • {s.totalMarks || 100} Marks
                </span>
              </div>

              <div className="space-y-3 pt-2">
                {(s.chapters || []).map((ch, idx) => (
                  <div key={idx} className="p-4 bg-slate-900 border border-slate-800 rounded-2xl space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-xs font-black text-white">{ch.name}</h4>
                      <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-400 text-[10px] font-black shrink-0">
                        {ch.weightage}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {(ch.subtopics || []).map((sub, i) => (
                        <span key={i} className="px-2 py-0.5 rounded-md bg-slate-800 text-[10px] text-slate-300 font-medium">
                          {sub}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800 flex items-center justify-between gap-2">
              <span className="text-[11px] text-slate-500 font-mono">
                {s.academicYear || '2026-2027'} • {(s.chapters || []).length} Chapter(s)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingSyllabus({
                    ...s,
                    chapters: (s.chapters || []).map(ch => ({ ...ch, subtopics: [...(ch.subtopics || [])] }))
                  })}
                  className="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-400 text-xs font-bold flex items-center gap-1 cursor-pointer"
                  title="Edit Syllabus & Chapters"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(`Delete syllabus "${s.subject} (${s.targetClass})"?`)) {
                      deleteSyllabus(s.id || (s as any)._id);
                    }
                  }}
                  className="px-3 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-bold flex items-center gap-1 cursor-pointer"
                  title="Delete Syllabus"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Edit Syllabus Modal */}
      {editingSyllabus && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="w-full max-w-2xl bg-slate-950 text-white rounded-3xl border border-slate-800 p-6 shadow-2xl max-h-[90vh] overflow-y-auto space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-emerald-400" />
                <h3 className="text-sm font-black uppercase tracking-wider">Edit Syllabus &amp; Chapter Breakdown</h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingSyllabus(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <CategoryField
                  label="Target Class / Category *"
                  required
                  value={editingSyllabus.targetClass || ''}
                  onChange={val => setEditingSyllabus({ ...editingSyllabus, targetClass: val })}
                  options={classOptions}
                  accentClass="focus:border-emerald-500"
                />

                <CategoryField
                  label="Subject *"
                  required
                  value={editingSyllabus.subject || ''}
                  onChange={val => setEditingSyllabus({ ...editingSyllabus, subject: val })}
                  options={subjectOptions}
                  accentClass="focus:border-emerald-500"
                />

                <CategoryField
                  label="Exam Board"
                  value={editingSyllabus.examBoard || ''}
                  onChange={val => setEditingSyllabus({ ...editingSyllabus, examBoard: val })}
                  options={boardOptions}
                  accentClass="focus:border-emerald-500"
                  showChips={false}
                />

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-300 block mb-1">Total Marks</label>
                    <input
                      type="number"
                      value={editingSyllabus.totalMarks || 100}
                      onChange={e => setEditingSyllabus({ ...editingSyllabus, totalMarks: Number(e.target.value) })}
                      className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-300 block mb-1">Academic Year</label>
                    <input
                      type="text"
                      value={editingSyllabus.academicYear || '2026-2027'}
                      onChange={e => setEditingSyllabus({ ...editingSyllabus, academicYear: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-3 pt-2 border-t border-slate-800">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black uppercase tracking-wider text-emerald-400">
                    Chapters ({(editingSyllabus.chapters || []).length})
                  </h4>
                  <button
                    type="button"
                    onClick={addEditChapter}
                    className="px-3 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-700/60 text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Chapter</span>
                  </button>
                </div>

                {(editingSyllabus.chapters || []).map((ch, idx) => (
                  <div key={idx} className="p-4 bg-slate-900/90 border border-slate-800 rounded-2xl space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-black text-slate-400 uppercase">Chapter #{idx + 1}</span>
                      {(editingSyllabus.chapters || []).length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeEditChapter(idx)}
                          className="text-[11px] text-rose-400 hover:text-rose-300 font-bold cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label className="text-[11px] font-bold text-slate-400 block mb-1">Chapter Title</label>
                        <input
                          type="text"
                          required
                          value={ch.name}
                          onChange={e => updateChapterField(idx, { name: e.target.value })}
                          className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[11px] font-bold text-slate-400 block mb-1">Weightage</label>
                          <input
                            type="text"
                            value={ch.weightage}
                            onChange={e => updateChapterField(idx, { weightage: e.target.value })}
                            className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-bold text-slate-400 block mb-1">Hours</label>
                          <input
                            type="number"
                            value={ch.estimatedHours}
                            onChange={e => updateChapterField(idx, { estimatedHours: Number(e.target.value) })}
                            className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-slate-400 block mb-1">Subtopics (Comma separated)</label>
                      <input
                        type="text"
                        value={(ch.subtopics || []).join(', ')}
                        onChange={e => updateChapterField(idx, {
                          subtopics: e.target.value.split(',').map(s => s.trim()).filter(Boolean)
                        })}
                        className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingSyllabus(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-bold text-slate-300 hover:bg-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-6 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer shadow-lg disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isSaving ? 'Saving...' : 'Save Syllabus Live'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
