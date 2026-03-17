import React, { useState } from 'react';
import { useStudents } from '../hooks/useStudents';
import { useAttendance } from '../hooks/useAttendance';
import { useBatches } from '../hooks/useBatches';
import { Calendar, CheckCircle2, XCircle, Clock, Search, ChevronLeft, ChevronRight, User, LayoutGrid } from 'lucide-react';

interface AttendanceSystemProps {
    studentsHook: ReturnType<typeof useStudents>;
    batchesHook: ReturnType<typeof useBatches>;
    attendanceHook: ReturnType<typeof useAttendance>;
}

export function AttendanceSystem({ studentsHook, batchesHook, attendanceHook }: AttendanceSystemProps) {
    const [currentDate] = useState(new Date().toISOString().split('T')[0]);
    const [batchFilter, setBatchFilter] = useState('');
    const [search, setSearch] = useState('');
    const { students, loading: studentsLoading } = studentsHook;
    const { batches } = batchesHook;
    const { records, markAttendance } = attendanceHook;

    const visibleStudents = students.filter(s => {
        const matchesBatch = !batchFilter || s.batchId === batchFilter;
        const matchesSearch = !search || `${s.firstName} ${s.lastName}`.toLowerCase().includes(search.toLowerCase());
        return matchesBatch && matchesSearch;
    });

    const stats = visibleStudents.reduce((acc, s) => {
        const record = records[s.id];
        if (record) {
            acc[record.status] += 1;
        } else {
            acc.unmarked += 1;
        }
        return acc;
    }, { present: 0, absent: 0, late: 0, unmarked: 0 });

    return (
        <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
            {/* Attendance Header & Calendar */}
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-2xl font-serif font-bold text-brand-charcoal">Daily Attendance</h3>
                    <p className="text-sm text-brand-charcoal/40 font-medium">Monitoring center presence today</p>
                </div>
                <div className="flex items-center gap-4 bg-white p-2 rounded-2xl border border-brand-charcoal/5 shadow-sm">
                    <button className="p-2 hover:bg-brand-cream rounded-xl transition-colors">
                        <ChevronLeft size={20} className="text-brand-charcoal/40" />
                    </button>
                    <div className="flex items-center gap-2 px-2">
                        <Calendar size={18} className="text-brand-sage" />
                        <span className="font-bold text-brand-charcoal">
                            {new Date(currentDate).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}
                        </span>
                    </div>
                    <button className="p-2 hover:bg-brand-cream rounded-xl transition-colors">
                        <ChevronRight size={20} className="text-brand-charcoal/40" />
                    </button>
                </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-4 gap-6">
                <AttendanceStat label="Present" count={stats.present} color="text-emerald-500" bg="bg-emerald-50" icon={<CheckCircle2 size={16} />} />
                <AttendanceStat label="Late Entry" count={stats.late} color="text-brand-blue" bg="bg-brand-blue/5" icon={<Clock size={16} />} />
                <AttendanceStat label="Absent" count={stats.absent} color="text-rose-500" bg="bg-rose-50" icon={<XCircle size={16} />} />
                <AttendanceStat label="Unmarked" count={stats.unmarked} color="text-brand-charcoal/30" bg="bg-brand-cream/50" icon={<User size={16} />} />
            </div>

            {/* Student List */}
            <div className="space-y-4">
                <div className="flex items-center gap-3">
                    <div className="relative flex-1 max-w-md">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-charcoal/20" size={18} />
                        <input
                            type="text"
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            placeholder="Search students..."
                            className="w-full pl-11 pr-5 py-3 bg-white border border-brand-charcoal/5 rounded-[20px] text-sm focus:outline-none focus:ring-2 focus:ring-brand-sage/10 transition-all font-medium"
                        />
                    </div>
                    {batches.length > 0 && (
                        <div className="flex items-center gap-2 bg-white border border-brand-charcoal/5 rounded-[20px] px-4 py-2.5 shadow-sm">
                            <LayoutGrid size={15} className="text-brand-charcoal/30 flex-shrink-0" />
                            <select
                                value={batchFilter}
                                onChange={e => setBatchFilter(e.target.value)}
                                className="text-sm font-bold text-brand-charcoal bg-transparent focus:outline-none cursor-pointer pr-1"
                            >
                                <option value="">All Batches</option>
                                {batches.map(b => (
                                    <option key={b.id} value={b.id}>{b.name}</option>
                                ))}
                            </select>
                        </div>
                    )}
                </div>

                <div className="bg-white rounded-[32px] border border-brand-charcoal/5 overflow-hidden shadow-sm">
                    <table className="w-full text-left border-collapse">
                        <thead className="bg-brand-cream/50 border-b border-brand-charcoal/5">
                            <tr>
                                <th className="px-8 py-5 text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest leading-none">Student</th>
                                <th className="px-8 py-5 text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest leading-none">Last Updated</th>
                                <th className="px-8 py-5 text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest leading-none text-right">Attendance Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-brand-charcoal/5">
                            {visibleStudents.map((student) => (
                                <tr key={student.id} className="group hover:bg-brand-cream/30 transition-colors">
                                    <td className="px-8 py-6">
                                        <div className="flex items-center gap-4">
                                            <div className="w-10 h-10 rounded-xl bg-brand-sage/10 flex items-center justify-center text-brand-sage font-bold text-sm">
                                                {student.firstName.charAt(0)}
                                            </div>
                                            <div>
                                                <h5 className="font-bold text-brand-charcoal text-base">{student.firstName} {student.lastName}</h5>
                                                <p className="text-xs font-medium text-brand-charcoal/40">Student ID: #{student.id.slice(0, 5)}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-8 py-6">
                                        <span className="text-sm font-medium text-brand-charcoal/40">
                                            {records[student.id]?.updatedAt
                                                ? new Date(records[student.id].updatedAt).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
                                                : '--:--'}
                                        </span>
                                    </td>
                                    <td className="px-8 py-6">
                                        <div className="flex items-center justify-end gap-2">
                                            <StatusToggle
                                                active={records[student.id]?.status === 'present'}
                                                onClick={() => markAttendance(student, 'present')}
                                                label="Present"
                                                activeClass="bg-emerald-500 text-white shadow-lg shadow-emerald-500/20"
                                                inactiveClass="bg-emerald-50 text-emerald-600 hover:bg-emerald-100"
                                            />
                                            <StatusToggle
                                                active={records[student.id]?.status === 'late'}
                                                onClick={() => markAttendance(student, 'late')}
                                                label="Late"
                                                activeClass="bg-brand-blue text-white shadow-lg shadow-brand-blue/20"
                                                inactiveClass="bg-brand-blue/5 text-brand-blue hover:bg-brand-blue/10"
                                            />
                                            <StatusToggle
                                                active={records[student.id]?.status === 'absent'}
                                                onClick={() => markAttendance(student, 'absent')}
                                                label="Absent"
                                                activeClass="bg-rose-500 text-white shadow-lg shadow-rose-500/20"
                                                inactiveClass="bg-rose-50 text-rose-600 hover:bg-rose-100"
                                            />
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {visibleStudents.length === 0 && !studentsLoading && (
                                <tr>
                                    <td colSpan={3} className="px-8 py-20 text-center">
                                        <p className="text-brand-charcoal/40 font-medium">No students registered yet.</p>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

function AttendanceStat({ label, count, color, bg, icon }: { label: string, count: number, color: string, bg: string, icon: React.ReactNode }) {
    return (
        <div className={`${bg} p-6 rounded-[32px] border border-brand-charcoal/5 shadow-sm flex items-center justify-between`}>
            <div>
                <p className={`text-[10px] font-black uppercase tracking-[0.2em] ${color} mb-1 flex items-center gap-2`}>
                    {icon} {label}
                </p>
                <p className="text-3xl font-serif font-bold text-brand-charcoal">{count}</p>
            </div>
        </div>
    );
}

function StatusToggle({ active, onClick, label, activeClass, inactiveClass }: { active: boolean, onClick: () => void, label: string, activeClass: string, inactiveClass: string }) {
    return (
        <button
            onClick={onClick}
            className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all duration-300 ${active ? activeClass : `text-brand-charcoal/30 ${inactiveClass}`}`}
        >
            {label}
        </button>
    );
}
