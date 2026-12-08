import React, { useMemo, useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  CheckCircle2,
  XCircle,
  UserCheck,
  Clock,
  Sparkles,
  UserX
} from 'lucide-react';
import { Holiday, StaffAttendance, StaffLeave, StaffMember } from '../../types';

interface StaffLeaveCalendarProps {
  mode: 'admin' | 'staff';
  staffList: StaffMember[];
  staffLeaves: StaffLeave[];
  staffAttendance: StaffAttendance[];
  holidays: Holiday[];
  branches: string[];
  currentStaffId?: string;
  onAddHoliday?: (holiday: {
    date: string;
    endDate?: string;
    title: string;
    type: 'Holiday' | 'Half Day' | 'Exam Off';
    branch?: string;
  }) => Promise<boolean>;
  onDeleteHoliday?: (holidayId: string) => Promise<boolean>;
  onReviewLeave?: (
    leaveId: string,
    review: {
      status?: 'Pending' | 'Approved' | 'Rejected';
      substituteStaffId?: string;
      substituteStaffName?: string;
      adminNote?: string;
    }
  ) => Promise<boolean>;
  onDeleteLeave?: (leaveId: string) => Promise<boolean>;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const toIsoDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const inDateRange = (target: string, start: string, end?: string) => {
  const effectiveEnd = end && end >= start ? end : start;
  return Boolean(start && target >= start && target <= effectiveEnd);
};

export const StaffLeaveCalendar: React.FC<StaffLeaveCalendarProps> = ({
  mode,
  staffList,
  staffLeaves,
  staffAttendance,
  holidays,
  branches,
  currentStaffId,
  onAddHoliday,
  onDeleteHoliday,
  onReviewLeave,
  onDeleteLeave
}) => {
  const todayStr = toIsoDate(new Date());
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState(todayStr);

  // Admin: Add Holiday state
  const [showHolidayForm, setShowHolidayForm] = useState(false);
  const [holTitle, setHolTitle] = useState('');
  const [holDate, setHolDate] = useState(todayStr);
  const [holEndDate, setHolEndDate] = useState(todayStr);
  const [holType, setHolType] = useState<'Holiday' | 'Half Day' | 'Exam Off'>('Holiday');
  const [holBranch, setHolBranch] = useState('All Branches');
  const [isSavingHol, setIsSavingHol] = useState(false);

  // Admin: per-leave substitute draft selection
  const [subDrafts, setSubDrafts] = useState<Record<string, { id: string; name: string }>>({});
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [busyLeaveId, setBusyLeaveId] = useState<string | null>(null);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();

  const calendarCells = useMemo(() => {
    const firstDayIdx = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ dateStr: string | null; dayNum: number | null }> = [];
    for (let i = 0; i < firstDayIdx; i++) cells.push({ dateStr: null, dayNum: null });
    for (let d = 1; d <= totalDays; d++) {
      cells.push({
        dateStr: `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
        dayNum: d
      });
    }
    return cells;
  }, [year, month]);

  const getDayData = (dateStr: string) => {
    const dayHolidays = holidays.filter(h => inDateRange(dateStr, h.date, h.endDate));
    const dayLeaves = staffLeaves.filter(l => inDateRange(dateStr, l.startDate, l.endDate));
    // Include daily attendance Absent/On Leave if not already represented by a leave request
    const dayAttOff = staffAttendance.filter(
      a =>
        a.date === dateStr &&
        (a.status === 'Absent' || a.status === 'On Leave') &&
        !dayLeaves.some(l => l.staffId === a.staffId && l.status !== 'Rejected')
    );
    return { dayHolidays, dayLeaves, dayAttOff };
  };

  const selectedDay = useMemo(() => getDayData(selectedDate), [selectedDate, holidays, staffLeaves, staffAttendance]);

  const upcomingHolidays = useMemo(
    () =>
      holidays
        .filter(h => (h.endDate || h.date) >= todayStr)
        .slice()
        .sort((a, b) => a.date.localeCompare(b.date)),
    [holidays, todayStr]
  );

  const upcomingLeaves = useMemo(
    () =>
      staffLeaves
        .filter(l => (l.endDate || l.startDate) >= todayStr && l.status !== 'Rejected')
        .slice()
        .sort((a, b) => a.startDate.localeCompare(b.startDate)),
    [staffLeaves, todayStr]
  );

  const handleCreateHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAddHoliday || !holTitle.trim() || !holDate) return;
    setIsSavingHol(true);
    const ok = await onAddHoliday({
      date: holDate,
      endDate: holEndDate >= holDate ? holEndDate : holDate,
      title: holTitle.trim(),
      type: holType,
      branch: holBranch
    });
    setIsSavingHol(false);
    if (ok) {
      setHolTitle('');
      setShowHolidayForm(false);
    }
  };

  const handleLeaveAction = async (
    leave: StaffLeave,
    nextStatus?: 'Pending' | 'Approved' | 'Rejected'
  ) => {
    if (!onReviewLeave) return;
    const draftSub = subDrafts[leave.id];
    const subId = draftSub ? draftSub.id : leave.substituteStaffId || '';
    const subName = draftSub ? draftSub.name : leave.substituteStaffName || '';
    setBusyLeaveId(leave.id);
    await onReviewLeave(leave.id, {
      ...(nextStatus ? { status: nextStatus } : {}),
      substituteStaffId: subId,
      substituteStaffName: subName,
      adminNote: noteDrafts[leave.id] ?? leave.adminNote ?? ''
    });
    setBusyLeaveId(null);
  };

  return (
    <div className="space-y-6">
      {/* Admin Holiday Adder Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-black text-white flex items-center gap-2">
            <Calendar className="w-5 h-5 text-primary-400" />
            <span>Shared Faculty Leave &amp; Future Holiday Calendar</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Track upcoming coaching holidays, scheduled teacher leaves, daily off status &amp; substitute coverage.
          </p>
        </div>

        {mode === 'admin' && onAddHoliday && (
          <button
            type="button"
            onClick={() => setShowHolidayForm(prev => !prev)}
            className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer w-fit"
          >
            <Plus className="w-4 h-4" />
            <span>{showHolidayForm ? 'Close Holiday Form' : 'Add Future Holiday'}</span>
          </button>
        )}
      </div>

      {/* Admin Add Holiday Inline Form */}
      {mode === 'admin' && showHolidayForm && (
        <form
          onSubmit={handleCreateHoliday}
          className="bg-slate-950/80 border border-purple-500/40 rounded-2xl p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
        >
          <div className="lg:col-span-2">
            <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1">Holiday Title *</label>
            <input
              type="text"
              required
              value={holTitle}
              onChange={e => setHolTitle(e.target.value)}
              placeholder="e.g. Winter Break / Republic Day / Exam Off"
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1">From Date *</label>
            <input
              type="date"
              required
              value={holDate}
              onChange={e => {
                setHolDate(e.target.value);
                if (holEndDate < e.target.value) setHolEndDate(e.target.value);
              }}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1">To Date</label>
            <input
              type="date"
              value={holEndDate}
              min={holDate}
              onChange={e => setHolEndDate(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500"
            />
          </div>
          <div className="flex gap-2">
            <select
              value={holType}
              onChange={e => setHolType(e.target.value as any)}
              className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-2 text-xs text-white focus:outline-none focus:border-purple-500"
            >
              <option value="Holiday">Holiday</option>
              <option value="Half Day">Half Day</option>
              <option value="Exam Off">Exam Off</option>
            </select>
            <button
              type="submit"
              disabled={isSavingHol}
              className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-black cursor-pointer disabled:opacity-50"
            >
              {isSavingHol ? 'Saving...' : 'Save'}
            </button>
          </div>
          <div className="sm:col-span-2 lg:col-span-5 flex flex-wrap items-center gap-2 text-[11px]">
            <span className="text-slate-400 font-bold">Branch Scope:</span>
            {['All Branches', ...branches.filter(b => b !== 'All Branches')].map(b => (
              <button
                key={b}
                type="button"
                onClick={() => setHolBranch(b)}
                className={`px-2.5 py-1 rounded-lg border cursor-pointer ${
                  holBranch === b
                    ? 'bg-purple-600 text-white border-purple-500 font-bold'
                    : 'bg-slate-900 text-slate-300 border-slate-700'
                }`}
              >
                {b}
              </button>
            ))}
          </div>
        </form>
      )}

      {/* Calendar Grid + Day Detail Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Interactive Monthly Grid */}
        <div className="lg:col-span-7 bg-slate-950/60 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-base font-black text-white">
              {MONTH_NAMES[month]} {year}
            </h4>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const d = new Date();
                  setCursor(new Date(d.getFullYear(), d.getMonth(), 1));
                  setSelectedDate(todayStr);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
              >
                Today
              </button>
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => setCursor(new Date(year, month - 1, 1))}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Next month"
                onClick={() => setCursor(new Date(year, month + 1, 1))}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            {WEEKDAYS.map(w => (
              <div key={w} className="py-1">{w}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {calendarCells.map((cell, idx) => {
              if (!cell.dateStr) {
                return <div key={`empty-${idx}`} className="h-14 sm:h-16 rounded-xl bg-slate-900/20" />;
              }
              const { dayHolidays, dayLeaves, dayAttOff } = getDayData(cell.dateStr);
              const isSelected = selectedDate === cell.dateStr;
              const isToday = cell.dateStr === todayStr;
              const approvedCount = dayLeaves.filter(l => l.status === 'Approved').length;
              const pendingCount = dayLeaves.filter(l => l.status === 'Pending').length;
              const offCount = approvedCount + dayAttOff.length;

              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  onClick={() => setSelectedDate(cell.dateStr!)}
                  className={`h-14 sm:h-16 rounded-xl p-1.5 flex flex-col justify-between text-left border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-primary-600/25 border-primary-400 shadow-sm'
                      : isToday
                      ? 'bg-slate-800/80 border-primary-500/50'
                      : 'bg-slate-900/70 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className={`text-xs font-black ${isToday ? 'text-primary-300' : 'text-white'}`}>
                      {cell.dayNum}
                    </span>
                    {dayHolidays.length > 0 && (
                      <span className="w-2 h-2 rounded-full bg-purple-400 shrink-0" title="Holiday" />
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {dayHolidays.length > 0 && (
                      <span className="text-[9px] font-black px-1 rounded bg-purple-500/25 text-purple-200 truncate max-w-full">
                        Hol
                      </span>
                    )}
                    {offCount > 0 && (
                      <span className="text-[9px] font-black px-1 rounded bg-rose-500/25 text-rose-200">
                        {offCount} Off
                      </span>
                    )}
                    {pendingCount > 0 && (
                      <span className="text-[9px] font-black px-1 rounded bg-amber-500/25 text-amber-200">
                        {pendingCount} Req
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-slate-800/80 text-[10px] font-bold text-slate-400">
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-purple-400" /> Institute Holiday</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-rose-400" /> Teacher Off / Approved Leave</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> Pending Leave Request</span>
          </div>
        </div>

        {/* Right: Selected Date Inspector ("Who is Off / Substitute / Holiday on Date") */}
        <div className="lg:col-span-5 bg-slate-950/60 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-primary-400">Selected Date</span>
              <h4 className="text-base font-black text-white">{selectedDate}</h4>
            </div>
            {selectedDate === todayStr && (
              <span className="text-[10px] font-black px-2.5 py-1 rounded-full bg-primary-950 text-primary-300 border border-primary-800">
                TODAY
              </span>
            )}
          </div>

          {/* Holidays on selected date */}
          {selectedDay.dayHolidays.map(h => (
            <div key={h.id} className="p-3 rounded-xl bg-purple-950/40 border border-purple-700/60 flex items-center justify-between gap-2">
              <div>
                <span className="text-[10px] font-black uppercase text-purple-300">{h.type} • {h.branch}</span>
                <p className="text-sm font-black text-white">{h.title}</p>
              </div>
              {mode === 'admin' && onDeleteHoliday && (
                <button
                  type="button"
                  onClick={() => onDeleteHoliday(h.id)}
                  className="p-1.5 rounded-lg bg-rose-950/70 text-rose-400 hover:bg-rose-900 cursor-pointer"
                  title="Delete Holiday"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}

          {/* Scheduled/Requested Teacher Leaves on selected date */}
          {selectedDay.dayLeaves.map(leave => {
            const draftSub = subDrafts[leave.id];
            const effectiveSubId = draftSub ? draftSub.id : (leave.substituteStaffId || '');
            const availableSubs = staffList.filter(s => s.id !== leave.staffId);
            return (
              <div key={leave.id} className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-black text-white flex items-center gap-1.5">
                      <UserX className="w-4 h-4 text-rose-400 shrink-0" />
                      <span>{leave.staffName}</span>
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {leave.leaveType} • {leave.startDate}{leave.endDate !== leave.startDate ? ` to ${leave.endDate}` : ''} • {leave.branch}
                    </p>
                  </div>
                  <span
                    className={`text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase ${
                      leave.status === 'Approved'
                        ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                        : leave.status === 'Rejected'
                        ? 'bg-rose-950 text-rose-400 border border-rose-800'
                        : 'bg-amber-950 text-amber-400 border border-amber-800'
                    }`}
                  >
                    {leave.status}
                  </span>
                </div>

                <p className="text-xs text-slate-300 bg-slate-950/70 p-2.5 rounded-lg border border-slate-800/80">
                  &ldquo;{leave.reason}&rdquo;
                </p>

                <div className="flex items-center gap-1.5 text-xs">
                  <UserCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span className="text-slate-400">Substitute:</span>
                  <span className="font-bold text-emerald-300">
                    {leave.substituteStaffName || 'Not Assigned Yet'}
                  </span>
                </div>

                {mode === 'admin' && onReviewLeave && (
                  <div className="pt-2 border-t border-slate-800 space-y-2">
                    <select
                      value={effectiveSubId}
                      onChange={e => {
                        const chosen = staffList.find(s => s.id === e.target.value);
                        setSubDrafts(prev => ({
                          ...prev,
                          [leave.id]: {
                            id: e.target.value,
                            name: chosen ? chosen.name : (e.target.value === 'director-cover' ? 'Director Aman Singh Gautam' : '')
                          }
                        }));
                      }}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-primary-500"
                    >
                      <option value="">-- Assign Substitute Teacher --</option>
                      <option value="director-cover">Director Aman Singh Gautam (Cover)</option>
                      {availableSubs.map(sub => (
                        <option key={sub.id} value={sub.id}>
                          {sub.name} ({sub.designation || 'Faculty'})
                        </option>
                      ))}
                    </select>

                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        disabled={busyLeaveId === leave.id}
                        onClick={() => handleLeaveAction(leave, 'Approved')}
                        className="flex-1 py-1.5 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{leave.status === 'Approved' ? 'Save Substitute' : 'Approve & Assign'}</span>
                      </button>
                      {leave.status !== 'Rejected' && (
                        <button
                          type="button"
                          disabled={busyLeaveId === leave.id}
                          onClick={() => handleLeaveAction(leave, 'Rejected')}
                          className="py-1.5 px-2.5 rounded-lg bg-rose-950 hover:bg-rose-900 text-rose-300 border border-rose-800 text-[11px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Reject</span>
                        </button>
                      )}
                      {onDeleteLeave && (
                        <button
                          type="button"
                          disabled={busyLeaveId === leave.id}
                          onClick={() => onDeleteLeave(leave.id)}
                          className="py-1.5 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] cursor-pointer"
                          title="Delete Entry"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {mode === 'staff' && leave.status === 'Pending' && currentStaffId === leave.staffId && onDeleteLeave && (
                  <button
                    type="button"
                    onClick={() => onDeleteLeave(leave.id)}
                    className="text-[11px] font-bold text-rose-400 hover:text-rose-300 cursor-pointer"
                  >
                    Cancel Request
                  </button>
                )}
              </div>
            );
          })}

          {/* Daily unmarked-leave Absent/On Leave attendance entries */}
          {selectedDay.dayAttOff.map(att => (
            <div key={att.id} className="p-3.5 rounded-xl bg-rose-950/20 border border-rose-800/60 space-y-1.5">
              <div className="flex items-center justify-between">
                <p className="text-sm font-black text-white">{att.staffName}</p>
                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-rose-950 text-rose-300 border border-rose-800 uppercase">
                  {att.status}
                </span>
              </div>
              <p className="text-xs text-slate-300 italic">&ldquo;{att.reason || 'Reported absent today'}&rdquo;</p>
              {att.substituteStaffName && (
                <p className="text-[11px] font-bold text-emerald-300 flex items-center gap-1">
                  <UserCheck className="w-3.5 h-3.5" /> Substitute: {att.substituteStaffName}
                </p>
              )}
            </div>
          ))}

          {selectedDay.dayHolidays.length === 0 && selectedDay.dayLeaves.length === 0 && selectedDay.dayAttOff.length === 0 && (
            <div className="text-center py-8 text-slate-400 text-xs">
              <Sparkles className="w-6 h-6 text-emerald-400 mx-auto mb-2" />
              All faculty active on {selectedDate}. No holidays or leaves recorded.
            </div>
          )}
        </div>
      </div>

      {/* Upcoming Future Leaves & Holidays Overview (Visible to Admin & Every Teacher) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
          <h4 className="text-xs font-black uppercase tracking-wider text-purple-300 flex items-center gap-1.5">
            <Calendar className="w-4 h-4" />
            <span>Upcoming Coaching Holidays ({upcomingHolidays.length})</span>
          </h4>
          {upcomingHolidays.length === 0 ? (
            <p className="text-xs text-slate-500">No upcoming holidays scheduled yet.</p>
          ) : (
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {upcomingHolidays.map(h => (
                <div
                  key={h.id}
                  onClick={() => setSelectedDate(h.date)}
                  className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-purple-500/50 flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div>
                    <p className="text-xs font-bold text-white">{h.title}</p>
                    <p className="text-[10px] text-slate-400">
                      {h.date}{h.endDate && h.endDate !== h.date ? ` to ${h.endDate}` : ''} • {h.type} • {h.branch}
                    </p>
                  </div>
                  {mode === 'admin' && onDeleteHoliday && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteHoliday(h.id);
                      }}
                      className="p-1.5 text-rose-400 hover:bg-rose-950 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
          <h4 className="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
            <Clock className="w-4 h-4" />
            <span>Scheduled Faculty Leaves &amp; Substitutes ({upcomingLeaves.length})</span>
          </h4>
          {upcomingLeaves.length === 0 ? (
            <p className="text-xs text-slate-500">No upcoming faculty leaves scheduled.</p>
          ) : (
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {upcomingLeaves.map(l => (
                <div
                  key={l.id}
                  onClick={() => setSelectedDate(l.startDate)}
                  className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-primary-500/50 flex items-start justify-between gap-2 cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">{l.staffName} • {l.leaveType}</p>
                    <p className="text-[10px] text-slate-400">
                      {l.startDate}{l.endDate !== l.startDate ? ` to ${l.endDate}` : ''} • Sub: <strong className="text-emerald-300">{l.substituteStaffName || 'TBD'}</strong>
                    </p>
                  </div>
                  <span
                    className={`text-[9px] font-black px-2 py-0.5 rounded-full uppercase shrink-0 ${
                      l.status === 'Approved'
                        ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                        : 'bg-amber-950 text-amber-400 border border-amber-800'
                    }`}
                  >
                    {l.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
