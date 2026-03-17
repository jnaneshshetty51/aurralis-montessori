import { useState } from 'react';
import { MoreVertical, User, Calendar, LayoutGrid } from 'lucide-react';
import type { Student } from '../../../../packages/shared/types';
import { StudentActionMenu } from './StudentActionMenu';

interface Props {
    students: Student[];
    onViewProfile: (student: Student) => void;
    onEdit: (student: Student) => void;
    onDelete: (student: Student) => void;
}

export function StudentList({ students, onViewProfile, onEdit, onDelete }: Props) {
    const [openMenuId, setOpenMenuId] = useState<string | null>(null);

    return (
        <div className="bg-white rounded-[32px] border border-brand-charcoal/5 overflow-hidden shadow-sm">
            <table className="w-full text-left border-collapse">
                <thead className="bg-brand-cream/50 border-b border-brand-charcoal/5">
                    <tr>
                        <th className="px-8 py-5 text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest leading-none">Student</th>
                        <th className="px-8 py-5 text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest leading-none">Batch</th>
                        <th className="px-8 py-5 text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest leading-none">Status</th>
                        <th className="px-8 py-5 text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest leading-none">Created</th>
                        <th className="px-8 py-5 text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest leading-none text-right">Actions</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-brand-charcoal/5">
                    {students.map((student) => (
                        <tr key={student.id} className="group hover:bg-brand-cream/30 transition-colors relative">
                            <td className="px-8 py-6">
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 rounded-2xl bg-brand-blue/10 flex items-center justify-center text-brand-blue overflow-hidden">
                                        {student.photoUrl ? (
                                            <img src={student.photoUrl} alt="" className="w-full h-full object-cover" />
                                        ) : (
                                            <User size={24} />
                                        )}
                                    </div>
                                    <div>
                                        <h5 className="font-bold text-brand-charcoal text-lg tracking-tight">
                                            {student.firstName} {student.lastName}
                                        </h5>
                                        <div className="flex items-center gap-3 mt-0.5">
                                            <span className="flex items-center gap-1 text-xs font-medium text-brand-charcoal/40">
                                                <Calendar size={12} /> {new Date(student.dateOfBirth).toLocaleDateString()}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </td>
                            <td className="px-8 py-6">
                                {student.batchName ? (
                                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-brand-sage/10 text-brand-sage rounded-full text-xs font-bold">
                                        <LayoutGrid size={10} />
                                        {student.batchName}
                                    </span>
                                ) : (
                                    <span className="text-xs text-brand-charcoal/20 font-medium">—</span>
                                )}
                            </td>
                            <td className="px-8 py-6">
                                <StatusBadge status={student.status} />
                            </td>
                            <td className="px-8 py-6">
                                <span className="text-sm font-medium text-brand-charcoal/60">
                                    {new Date(student.createdAt).toLocaleDateString()}
                                </span>
                            </td>
                            <td className="px-8 py-6 text-right relative">
                                <button
                                    onClick={() => setOpenMenuId(openMenuId === student.id ? null : student.id)}
                                    className="p-2 hover:bg-brand-cream rounded-xl transition-colors text-brand-charcoal/40 hover:text-brand-charcoal"
                                >
                                    <MoreVertical size={20} />
                                </button>
                                {openMenuId === student.id && (
                                    <StudentActionMenu
                                        student={student}
                                        onViewProfile={onViewProfile}
                                        onEdit={onEdit}
                                        onDelete={onDelete}
                                        onClose={() => setOpenMenuId(null)}
                                    />
                                )}
                            </td>
                        </tr>
                    ))}
                    {students.length === 0 && (
                        <tr>
                            <td colSpan={5} className="px-8 py-20 text-center">
                                <div className="max-w-xs mx-auto space-y-4">
                                    <div className="w-16 h-16 bg-brand-cream rounded-3xl flex items-center justify-center mx-auto text-brand-charcoal/20">
                                        <User size={32} />
                                    </div>
                                    <h6 className="text-lg font-bold text-brand-charcoal">No students found</h6>
                                    <p className="text-sm text-brand-charcoal/40 font-medium">Start building your community by adding your first student.</p>
                                </div>
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
    );
}

function StatusBadge({ status }: { status: Student['status'] }) {
    const styles: Record<Student['status'], string> = {
        active: 'bg-emerald-50 text-emerald-600 border-emerald-100',
        inactive: 'bg-rose-50 text-rose-600 border-rose-100',
        lead: 'bg-brand-blue/10 text-brand-blue border-brand-blue/20'
    };

    return (
        <span className={`px-3 py-1.5 rounded-full text-xs font-bold border ${styles[status]}`}>
            {status.toUpperCase()}
        </span>
    );
}
