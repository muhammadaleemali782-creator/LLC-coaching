import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  Smartphone,
  Download,
  CheckCircle2,
  Bell,
  WifiOff,
  Radio,
  Award,
  ShieldCheck,
  ChevronRight,
  GraduationCap,
  Shield,
  Users,
  FileText
} from 'lucide-react';

export const AppDownloadSection: React.FC = () => {
  const { courses, websiteSettings, showToast } = useApp();
  const [activeScreen, setActiveScreen] = useState<'home' | 'courses' | 'live' | 'profile'>('home');
  const instituteName = websiteSettings?.instituteName || 'Learning Coaching Center (L.C.C.)';
  const directorName = websiteSettings?.directorName || 'Aman Singh Gautam';

  const apks = [
    {
      title: 'Student App APK',
      subtitle: 'Live Classes, Live PDFs, Study Vault, Mock Tests & Offline Saved Notes',
      href: './LCC-Student-v1.0.apk',
      filename: 'LCC-Student-v1.0.apk',
      badge: 'For Students',
      color: 'from-[#0066FF] to-indigo-600',
      icon: GraduationCap
    },
    {
      title: 'Staff / Teacher APK',
      subtitle: 'Live Stream & Live PDF Studio, PDF Notes Upload, Branch Attendance & Tasks',
      href: './LCC-Staff-v1.0.apk',
      filename: 'LCC-Staff-v1.0.apk',
      badge: 'For Faculty',
      color: 'from-indigo-700 to-slate-900',
      icon: Users
    },
    {
      title: 'Admin Control APK',
      subtitle: 'Full Director Hub, Live Classes Monitor, Approvals, Fee Ledger & Visual Editor',
      href: './LCC-Admin-v1.0.apk',
      filename: 'LCC-Admin-v1.0.apk',
      badge: 'For Director',
      color: 'from-slate-900 to-black',
      icon: Shield
    }
  ];

  return (
    <section id="app-download-section" className="py-20 px-4 sm:px-6 lg:px-8 bg-slate-50 relative overflow-hidden">
      <div className="max-w-7xl mx-auto">
        <div className="text-center max-w-3xl mx-auto mb-14">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-blue-600 text-xs font-bold uppercase tracking-wider mb-3">
            <Smartphone className="w-3.5 h-3.5" />
            <span>Official Android Applications</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mb-4">
            Download Official <span className="text-blue-600">L.C.C. Android APKs</span>
          </h2>
          <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
            Dedicated signed Android apps for Students, Teachers &amp; Staff, and Admin with Live Stream, Live PDF, and Offline Vault support.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Column: Live Institute Mobile App Preview */}
          <div className="lg:col-span-5 flex flex-col items-center">
            <div className="flex items-center gap-1 bg-slate-100/90 p-1.5 rounded-2xl border border-slate-200 shadow-sm mb-6 max-w-md w-full overflow-x-auto scrollbar-none justify-center">
              {[
                { id: 'home', label: 'Home' },
                { id: 'courses', label: 'Batches' },
                { id: 'live', label: 'Live PDF' },
                { id: 'profile', label: 'Portal' }
              ].map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveScreen(tab.id as any)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    activeScreen === tab.id
                      ? 'bg-[#0066FF] text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full max-w-[310px] aspect-[9/18] bg-slate-950 rounded-[44px] p-3.5 shadow-2xl border-4 border-slate-800 ring-1 ring-slate-900/50 overflow-hidden select-none">
              <div className="absolute top-6 left-1/2 -translate-x-1/2 w-24 h-5 bg-black rounded-full z-30 flex items-center justify-end px-2">
                <div className="w-2.5 h-2.5 rounded-full bg-slate-900 border border-slate-700" />
              </div>

              <div className="w-full h-full bg-white rounded-[34px] overflow-y-auto overflow-x-hidden pt-8 pb-14 flex flex-col justify-between relative text-slate-800 text-xs font-sans">
                {activeScreen === 'home' && (
                  <div className="p-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 min-w-0">
                        <img
                          src={websiteSettings?.logoUrl || './logo.jpg'}
                          alt={instituteName}
                          className="w-8 h-8 rounded-full object-contain border border-slate-200 bg-white shrink-0"
                        />
                        <div className="min-w-0">
                          <span className="text-[10px] text-slate-400 block font-medium truncate">{websiteSettings?.shortName || 'L.C.C.'} Mobile</span>
                          <span className="font-bold text-slate-900 text-xs truncate block">{instituteName}</span>
                        </div>
                      </div>
                      <Bell className="w-4 h-4 text-blue-600 shrink-0" />
                    </div>

                    <div className="bg-gradient-to-r from-[#0066FF] to-indigo-600 rounded-2xl p-4 text-white space-y-1.5 shadow-md">
                      <span className="text-[9px] font-black uppercase tracking-wider bg-white/20 px-2 py-0.5 rounded-full inline-block">
                        LIVE CLASSES &amp; NOTES
                      </span>
                      <h4 className="font-extrabold text-sm leading-tight">
                        Synchronized Live Stream &amp; Live PDF
                      </h4>
                      <p className="text-[10px] text-blue-100">
                        Real-time teacher slides, annotations, laser pointer &amp; doubt chat.
                      </p>
                    </div>

                    <div className="space-y-2">
                      <span className="font-bold text-slate-900 text-xs block">Active Coaching Batches</span>
                      {courses.slice(0, 2).map(c => (
                        <div key={c.id} className="p-2.5 rounded-2xl bg-white border border-slate-100 shadow-sm flex items-center gap-3">
                          <img src={c.image} alt={c.title} className="w-12 h-12 rounded-xl object-cover shrink-0" />
                          <div className="flex-1 min-w-0">
                            <h5 className="font-bold text-slate-900 text-[11px] truncate">{c.title}</h5>
                            <span className="text-[10px] text-slate-500 block truncate">{c.targetClass}</span>
                            <span className="font-black text-blue-600 text-xs">Rs. {c.discountFee}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeScreen === 'courses' && (
                  <div className="p-4 space-y-3">
                    <h4 className="font-black text-slate-900 text-sm">Academic Batches ({courses.length})</h4>
                    {courses.map(c => (
                      <div key={c.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                        <div className="font-bold text-slate-900 text-[11px]">{c.title}</div>
                        <div className="flex justify-between text-[10px] text-slate-500">
                          <span>{c.targetClass}</span>
                          <span className="font-black text-blue-600">Rs. {c.discountFee}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {activeScreen === 'live' && (
                  <div className="p-4 space-y-3">
                    <div className="p-3 rounded-2xl bg-slate-900 text-white space-y-2">
                      <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-rose-600 text-[9px] font-black uppercase">
                        <Radio className="w-3 h-3" />
                        <span>Live Classroom</span>
                      </div>
                      <p className="text-xs font-bold">Teacher Page Flip &amp; Pen Sync</p>
                      <p className="text-[10px] text-slate-300">
                        Students see every page change, annotation stroke, laser pointer, and can save PDFs offline.
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-blue-50 border border-blue-100 text-[11px] text-blue-900 font-semibold">
                      Faculty can broadcast via Camera/Screen Share, YouTube Live, Meet, or Live PDF Only mode.
                    </div>
                  </div>
                )}

                {activeScreen === 'profile' && (
                  <div className="p-4 space-y-4">
                    <div className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-100">
                      <img
                        src={websiteSettings?.directorPhotoUrl || './assets/founder.png'}
                        alt={directorName}
                        className="w-11 h-11 rounded-full object-cover border border-blue-500"
                      />
                      <div>
                        <h4 className="font-bold text-xs text-slate-900">{directorName}</h4>
                        <span className="text-[10px] text-slate-500 block">Director, L.C.C. Varanasi</span>
                      </div>
                    </div>
                    <div className="space-y-1.5 text-[11px] font-bold text-slate-700">
                      <div className="p-2.5 rounded-xl bg-slate-50 flex items-center justify-between">
                        <span>Verified Student Portal</span>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 flex items-center justify-between">
                        <span>Staff &amp; Teacher Studio</span>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 flex items-center justify-between">
                        <span>Offline Study Vault</span>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                      </div>
                    </div>
                  </div>
                )}

                <div className="absolute bottom-0 left-0 right-0 h-12 bg-white border-t border-slate-100 flex items-center justify-around px-2 text-[10px] font-bold text-slate-400">
                  {(['home', 'courses', 'live', 'profile'] as const).map(k => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setActiveScreen(k)}
                      className={`capitalize cursor-pointer ${activeScreen === k ? 'text-blue-600 font-black' : ''}`}
                    >
                      {k}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Direct Signed Download Links for ALL 3 APKs */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs uppercase tracking-wider">
              <CheckCircle2 className="w-4 h-4" />
              <span>3 Signed Release APKs Ready</span>
            </div>

            <h3 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight leading-snug">
              Student, Staff &amp; Admin <br />
              <span className="text-blue-600">Dedicated Android Apps</span>
            </h3>

            <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
              Install the dedicated APK for your role below. All three apps sync directly with <strong>{instituteName}</strong> and support Live Streaming, Live PDF annotations, and offline caching.
            </p>

            <div className="space-y-3">
              {apks.map(app => {
                const Icon = app.icon;
                return (
                  <div
                    key={app.filename}
                    className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-blue-300 transition-colors"
                  >
                    <div className="flex items-start gap-3.5">
                      <div className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${app.color} text-white flex items-center justify-center shrink-0 shadow-sm`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-sm font-black text-slate-900">{app.title}</h4>
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold">
                            {app.badge}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 leading-snug">{app.subtitle}</p>
                      </div>
                    </div>

                    <a
                      href={app.href}
                      download={app.filename}
                      onClick={() => showToast(`Downloading ${app.filename}...`, 'success')}
                      className={`px-4 py-2.5 rounded-xl bg-gradient-to-r ${app.color} text-white text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 shadow-sm hover:opacity-95 shrink-0`}
                    >
                      <Download className="w-4 h-4" />
                      <span>Download APK</span>
                    </a>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="p-3.5 rounded-2xl bg-white border border-slate-200 flex items-center gap-3">
                <WifiOff className="w-5 h-5 text-blue-600 shrink-0" />
                <span className="text-xs font-bold text-slate-800">Offline Study Notes Vault</span>
              </div>
              <div className="p-3.5 rounded-2xl bg-white border border-slate-200 flex items-center gap-3">
                <FileText className="w-5 h-5 text-blue-600 shrink-0" />
                <span className="text-xs font-bold text-slate-800">Real-Time Synced Live PDFs</span>
              </div>
              <div className="p-3.5 rounded-2xl bg-white border border-slate-200 flex items-center gap-3">
                <Award className="w-5 h-5 text-blue-600 shrink-0" />
                <span className="text-xs font-bold text-slate-800">Timed Quizzes &amp; Certificates</span>
              </div>
              <div className="p-3.5 rounded-2xl bg-white border border-slate-200 flex items-center gap-3">
                <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0" />
                <span className="text-xs font-bold text-slate-800">Protected Screen &amp; File Upload</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
