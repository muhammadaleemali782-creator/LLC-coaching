import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { AdminSkeleton } from '../common/AdminSkeleton';
import {
  IndianRupee,
  RefreshCw,
  Search,
  CheckCircle2,
  Clock,
  XCircle,
  Smartphone,
  CreditCard,
  Building,
  Trash2,
  BookOpen
} from 'lucide-react';

interface UnifiedFeeEntry {
  id: string;
  origin: 'online' | 'branch';
  studentName: string;
  contact: string;
  courseName: string;
  sourceLabel: string;
  sourceDetail: string;
  refCode: string;
  date: string;
  amount: number;
  status: 'Completed' | 'Pending Verification' | 'Rejected';
}

export const FeeLedgerManager: React.FC = () => {
  const {
    transactions,
    branchAdmissions,
    isAdminDataLoading,
    refreshTransactions,
    refreshStaffData,
    approveTransaction,
    deleteTransaction,
    showToast
  } = useApp();

  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'completed' | 'pending' | 'online' | 'branch'>('all');
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    refreshTransactions();
    refreshStaffData();
  }, []);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await Promise.all([refreshTransactions(), refreshStaffData()]);
    setIsRefreshing(false);
    showToast('Fee collection & branch ledger synced from MongoDB.', 'info');
  };

  const entries: UnifiedFeeEntry[] = useMemo(() => {
    const onlineEntries: UnifiedFeeEntry[] = (transactions || []).map(t => {
      const isRazorpay = (t.paymentMethod || '').toLowerCase().includes('razorpay');
      return {
        id: t.id,
        origin: 'online',
        studentName: t.studentName || 'Student',
        contact: [t.studentPhone, t.studentEmail].filter(Boolean).join(' • '),
        courseName: t.courseName || 'Academic Course',
        sourceLabel: isRazorpay ? 'Razorpay Gateway' : 'Direct UPI / QR',
        sourceDetail: t.paymentMethod || 'Online Payment',
        refCode: t.utrNumber || t.id,
        date: t.date || '',
        amount: Number(t.amount) || 0,
        status: t.status === 'Completed' ? 'Completed' : t.status === 'Rejected' ? 'Rejected' : 'Pending Verification'
      };
    });

    const branchEntries: UnifiedFeeEntry[] = (branchAdmissions || [])
      .filter(a => a.admissionType === 'Enrolled' || Number(a.feesPaid) > 0)
      .map(a => ({
        id: a.id,
        origin: 'branch',
        studentName: a.studentName,
        contact: [a.phone, a.email].filter(Boolean).join(' • '),
        courseName: a.courseName || a.targetClass || 'Branch Admission',
        sourceLabel: a.branch || 'Branch Desk',
        sourceDetail: `Collected by ${a.assignedTeacherName || 'Staff Desk'}`,
        refCode: 'Branch Desk',
        date: a.date || '',
        amount: Number(a.feesPaid) || 0,
        status: 'Completed'
      }));

    return [...onlineEntries, ...branchEntries].sort((a, b) => b.date.localeCompare(a.date));
  }, [transactions, branchAdmissions]);

  const summary = useMemo(() => {
    const completed = entries.filter(e => e.status === 'Completed');
    const pending = entries.filter(e => e.status === 'Pending Verification');
    const totalCollected = completed.reduce((s, e) => s + e.amount, 0);
    const totalPending = pending.reduce((s, e) => s + e.amount, 0);

    const upiTotal = completed
      .filter(e => e.origin === 'online' && e.sourceLabel === 'Direct UPI / QR')
      .reduce((s, e) => s + e.amount, 0);
    const razorpayTotal = completed
      .filter(e => e.origin === 'online' && e.sourceLabel === 'Razorpay Gateway')
      .reduce((s, e) => s + e.amount, 0);
    const branchTotal = completed
      .filter(e => e.origin === 'branch')
      .reduce((s, e) => s + e.amount, 0);

    const bySource = new Map<string, { total: number; count: number }>();
    const byCourse = new Map<string, { total: number; count: number }>();

    for (const e of completed) {
      const s = bySource.get(e.sourceLabel) || { total: 0, count: 0 };
      s.total += e.amount;
      s.count += 1;
      bySource.set(e.sourceLabel, s);

      const c = byCourse.get(e.courseName) || { total: 0, count: 0 };
      c.total += e.amount;
      c.count += 1;
      byCourse.set(e.courseName, c);
    }

    return {
      totalCollected,
      totalPending,
      pendingCount: pending.length,
      completedCount: completed.length,
      upiTotal,
      razorpayTotal,
      branchTotal,
      sourceList: Array.from(bySource.entries()).sort((a, b) => b[1].total - a[1].total),
      courseList: Array.from(byCourse.entries()).sort((a, b) => b[1].total - a[1].total)
    };
  }, [entries]);

  const filteredEntries = entries.filter(e => {
    if (filterMode === 'completed' && e.status !== 'Completed') return false;
    if (filterMode === 'pending' && e.status !== 'Pending Verification') return false;
    if (filterMode === 'online' && e.origin !== 'online') return false;
    if (filterMode === 'branch' && e.origin !== 'branch') return false;

    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      e.studentName.toLowerCase().includes(q) ||
      e.contact.toLowerCase().includes(q) ||
      e.courseName.toLowerCase().includes(q) ||
      e.sourceLabel.toLowerCase().includes(q) ||
      e.sourceDetail.toLowerCase().includes(q) ||
      e.refCode.toLowerCase().includes(q)
    );
  });

  const handleDeleteTxn = async (entry: UnifiedFeeEntry) => {
    if (entry.origin !== 'online') return;
    if (!window.confirm(`Delete transaction record for "${entry.studentName}" (₹${entry.amount})?`)) return;
    await deleteTransaction(entry.id);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-black text-white flex items-center gap-2">
              <IndianRupee className="w-6 h-6 text-emerald-400" />
              <span>Fee Collection, Sources & Student Ledger</span>
            </h2>
            <button
              type="button"
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-white cursor-pointer"
              title="Sync Fee Ledger from MongoDB"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-emerald-400' : ''}`} />
            </button>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Track total verified revenue, kahan-kahan se aayi (UPI / Razorpay / Branch Desk / Course), aur har student ki payment history.
          </p>
        </div>

        <div className="w-full sm:w-64 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search student, UTR, branch, course..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {isAdminDataLoading || isRefreshing ? (
        <div className="space-y-4">
          <AdminSkeleton variant="kpi" count={3} />
          <AdminSkeleton variant="table" count={5} />
        </div>
      ) : (
        <>
          {/* Summary KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-3xl bg-gradient-to-br from-emerald-950/80 to-slate-950 border border-emerald-500/30 space-y-1">
              <span className="text-[11px] font-bold text-emerald-300 uppercase tracking-wider">Total Fees Collected</span>
              <h3 className="text-2xl sm:text-3xl font-black text-white">₹{summary.totalCollected.toLocaleString()}</h3>
              <p className="text-[11px] text-emerald-400 font-semibold">{summary.completedCount} Verified Payments</p>
            </div>

            <div className="p-5 rounded-3xl bg-slate-950 border border-slate-800 space-y-1">
              <div className="flex items-center justify-between text-blue-400">
                <span className="text-[11px] font-bold uppercase tracking-wider">Direct UPI / QR</span>
                <Smartphone className="w-4 h-4" />
              </div>
              <h3 className="text-2xl font-black text-white">₹{summary.upiTotal.toLocaleString()}</h3>
              <p className="text-[11px] text-slate-400">Verified Student UPI</p>
            </div>

            <div className="p-5 rounded-3xl bg-slate-950 border border-slate-800 space-y-1">
              <div className="flex items-center justify-between text-purple-400">
                <span className="text-[11px] font-bold uppercase tracking-wider">Razorpay &amp; Branch Desk</span>
                <CreditCard className="w-4 h-4" />
              </div>
              <h3 className="text-2xl font-black text-white">₹{(summary.razorpayTotal + summary.branchTotal).toLocaleString()}</h3>
              <p className="text-[11px] text-slate-400">
                Razorpay: ₹{summary.razorpayTotal.toLocaleString()} • Branch: ₹{summary.branchTotal.toLocaleString()}
              </p>
            </div>

            <div className="p-5 rounded-3xl bg-slate-950 border border-amber-500/30 space-y-1">
              <div className="flex items-center justify-between text-amber-400">
                <span className="text-[11px] font-bold uppercase tracking-wider">Pending Verification</span>
                <Clock className="w-4 h-4" />
              </div>
              <h3 className="text-2xl font-black text-amber-300">₹{summary.totalPending.toLocaleString()}</h3>
              <p className="text-[11px] text-amber-400/90">{summary.pendingCount} Awaiting Approval</p>
            </div>
          </div>

          {/* Source & Course Breakdown ("Kahan-Kahan Se Aayi") */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-slate-950 border border-slate-800 rounded-3xl p-5 space-y-4">
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <Building className="w-4 h-4 text-blue-400" />
                <span>Collection by Source / Branch (Kahan Se Aayi)</span>
              </h3>
              {summary.sourceList.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">Abhi tak koi verified fee entry nahi hai.</p>
              ) : (
                <div className="space-y-3">
                  {summary.sourceList.map(([src, stats]) => (
                    <div key={src} className="flex items-center justify-between bg-slate-900/70 border border-slate-800 px-4 py-3 rounded-2xl">
                      <div>
                        <p className="text-xs font-bold text-white">{src}</p>
                        <p className="text-[11px] text-slate-400">{stats.count} Student Payment(s)</p>
                      </div>
                      <span className="text-sm font-black text-emerald-400">₹{stats.total.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-3xl p-5 space-y-4">
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-emerald-400" />
                <span>Collection by Course / Batch</span>
              </h3>
              {summary.courseList.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">Abhi tak koi verified course fee nahi aayi.</p>
              ) : (
                <div className="space-y-3">
                  {summary.courseList.map(([course, stats]) => (
                    <div key={course} className="flex items-center justify-between bg-slate-900/70 border border-slate-800 px-4 py-3 rounded-2xl">
                      <div className="pr-3">
                        <p className="text-xs font-bold text-white line-clamp-1">{course}</p>
                        <p className="text-[11px] text-slate-400">{stats.count} Enrollment(s)</p>
                      </div>
                      <span className="text-sm font-black text-blue-400 shrink-0">₹{stats.total.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'all', label: `All Entries (${entries.length})` },
              { id: 'completed', label: `Verified Collected (${summary.completedCount})` },
              { id: 'pending', label: `Pending Review (${summary.pendingCount})` },
              { id: 'online', label: 'Online (UPI / Razorpay)' },
              { id: 'branch', label: 'Branch Desk Cash/Admin' }
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterMode(tab.id as any)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                  filterMode === tab.id
                    ? 'bg-emerald-600 text-white shadow-md'
                    : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Student-by-Student Fee Ledger Table ("Kiske-Kiske Se Aayi") */}
          <div className="bg-slate-950 border border-slate-800 rounded-3xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 bg-slate-900/60">
                    <th className="p-4 font-bold">Student (Kisse Aayi)</th>
                    <th className="p-4 font-bold">Course / Batch</th>
                    <th className="p-4 font-bold">Source / Branch (Kahan Se)</th>
                    <th className="p-4 font-bold">UTR / Ref</th>
                    <th className="p-4 font-bold">Date</th>
                    <th className="p-4 font-bold">Amount</th>
                    <th className="p-4 font-bold">Status</th>
                    <th className="p-4 font-bold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {filteredEntries.map(entry => (
                    <tr key={`${entry.origin}-${entry.id}`} className="hover:bg-slate-900/40 transition-colors">
                      <td className="p-4">
                        <div className="font-black text-white">{entry.studentName}</div>
                        <div className="text-[11px] text-slate-400 font-mono">{entry.contact || 'No contact'}</div>
                      </td>
                      <td className="p-4 font-bold text-blue-400 max-w-[200px] truncate">{entry.courseName}</td>
                      <td className="p-4">
                        <div className="font-bold text-slate-200">{entry.sourceLabel}</div>
                        <div className="text-[11px] text-slate-400">{entry.sourceDetail}</div>
                      </td>
                      <td className="p-4 font-mono text-amber-300 font-bold">{entry.refCode}</td>
                      <td className="p-4 font-mono text-slate-400">{entry.date}</td>
                      <td className="p-4 font-black text-white text-sm">₹{entry.amount.toLocaleString()}</td>
                      <td className="p-4">
                        {entry.status === 'Completed' ? (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> Verified
                          </span>
                        ) : entry.status === 'Rejected' ? (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-red-500/20 text-red-400 border border-red-500/30 inline-flex items-center gap-1">
                            <XCircle className="w-3 h-3" /> Rejected
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-amber-500/20 text-amber-300 border border-amber-500/30 inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" /> Pending
                          </span>
                        )}
                      </td>
                      <td className="p-4 text-right">
                        {entry.origin === 'online' ? (
                          <div className="flex items-center justify-end gap-2">
                            {entry.status === 'Pending Verification' && (
                              <button
                                type="button"
                                onClick={() => approveTransaction(entry.id)}
                                className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer"
                              >
                                Approve
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDeleteTxn(entry)}
                              className="p-1.5 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/15 cursor-pointer"
                              title="Delete Transaction Record"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-500 font-medium">Staff Logged</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {filteredEntries.length === 0 && (
                    <tr>
                      <td colSpan={8} className="p-10 text-center text-slate-500">
                        No fee transactions found matching your filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
