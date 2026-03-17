import React, { useState } from 'react';
import { X, Plus, LayoutGrid, Users, Trash2, Pencil, GraduationCap, BookOpen } from 'lucide-react';
import { useBatches } from '../hooks/useBatches';
import { useUsers } from '../hooks/useUsers';
import { useStudents } from '../hooks/useStudents';
import { supabase, isSupabaseConfigured } from '../../../../packages/shared/supabase';
import type { Batch } from '../../../../packages/shared/types';

// ── Field helper ──────────────────────────────────────────────────────────────

function Field({ label, value, onChange, required, placeholder, type = 'text', children }: {
    label: string; value?: string; onChange?: (v: string) => void;
    required?: boolean; placeholder?: string; type?: string;
    children?: React.ReactNode;
}) {
    return (
        <div>
            <label className="block text-xs font-bold text-brand-charcoal/50 uppercase tracking-widest mb-1.5">{label}</label>
            {children ?? (
                <input
                    type={type}
                    value={value}
                    onChange={e => onChange?.(e.target.value)}
                    required={required}
                    placeholder={placeholder}
                    className="w-full px-5 py-3.5 bg-brand-cream border border-brand-charcoal/10 rounded-2xl text-sm font-medium text-brand-charcoal placeholder-brand-charcoal/30 focus:outline-none focus:ring-2 focus:ring-brand-sage/40 transition-all"
                />
            )}
        </div>
    );
}

// ── Create / Edit Modal ───────────────────────────────────────────────────────

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    existing?: Batch;
    onSave: (data: Omit<Batch, 'id' | 'createdAt'>) => Promise<void>;
}

const AGE_GROUPS = ['2-3 years', '3-4 years', '4-5 years', '5-6 years', 'Mixed (2-6 years)'];
const ACADEMIC_YEARS = ['2024-25', '2025-26', '2026-27'];

function BatchModal({ isOpen, onClose, existing, onSave, teachers }: ModalProps & { teachers: any[] }) {
    const [form, setForm] = useState({
        name: existing?.name ?? '',
        ageGroup: existing?.ageGroup ?? AGE_GROUPS[0],
        classTeacherId: existing?.classTeacherId ?? '',
        classTeacherName: existing?.classTeacherName ?? '',
        academicYear: existing?.academicYear ?? '2025-26',
    });
    const [loading, setLoading] = useState(false);

    if (!isOpen) return null;

    const set = <K extends keyof typeof form>(k: K) => (v: string) =>
        setForm(f => ({ ...f, [k]: v }));

    const handleTeacher = (uid: string) => {
        const t = teachers.find(t => t.uid === uid);
        setForm(f => ({
            ...f,
            classTeacherId: uid,
            classTeacherName: t?.displayName ?? '',
        }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.name.trim()) return;
        setLoading(true);
        try {
            await onSave({
                name: form.name.trim(),
                ageGroup: form.ageGroup,
                classTeacherId: form.classTeacherId,
                classTeacherName: form.classTeacherName,
                academicYear: form.academicYear,
            });
            onClose();
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-brand-charcoal/40 backdrop-blur-sm">
            <div className="bg-brand-cream w-full max-w-lg rounded-[40px] shadow-2xl overflow-hidden border border-white/50 animate-in fade-in zoom-in duration-300">
                <div className="px-10 py-8 border-b border-brand-charcoal/5 flex justify-between items-center bg-white">
                    <div>
                        <h3 className="text-2xl font-serif font-bold text-brand-charcoal">
                            {existing ? 'Edit Batch' : 'New Batch'}
                        </h3>
                        <p className="text-xs text-brand-charcoal/40 font-bold uppercase tracking-widest mt-1">
                            {existing ? 'Update batch details' : 'Create a class group'}
                        </p>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-brand-cream rounded-2xl transition-colors text-brand-charcoal/40 hover:text-brand-charcoal"
                    >
                        <X size={24} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-10 space-y-5">
                    <Field
                        label="Batch Name"
                        value={form.name}
                        onChange={set('name')}
                        placeholder="e.g. Toddlers A, Primary B"
                        required
                    />

                    <div className="grid grid-cols-2 gap-5">
                        <Field label="Age Group">
                            <select
                                value={form.ageGroup}
                                onChange={e => set('ageGroup')(e.target.value)}
                                className="w-full px-5 py-3.5 bg-brand-cream border border-brand-charcoal/10 rounded-2xl text-sm font-medium text-brand-charcoal focus:outline-none focus:ring-2 focus:ring-brand-sage/40 transition-all"
                            >
                                {AGE_GROUPS.map(g => <option key={g}>{g}</option>)}
                            </select>
                        </Field>

                        <Field label="Academic Year">
                            <select
                                value={form.academicYear}
                                onChange={e => set('academicYear')(e.target.value)}
                                className="w-full px-5 py-3.5 bg-brand-cream border border-brand-charcoal/10 rounded-2xl text-sm font-medium text-brand-charcoal focus:outline-none focus:ring-2 focus:ring-brand-sage/40 transition-all"
                            >
                                {ACADEMIC_YEARS.map(y => <option key={y}>{y}</option>)}
                            </select>
                        </Field>
                    </div>

                    <Field label="Class Teacher (optional)">
                        <select
                            value={form.classTeacherId}
                            onChange={e => handleTeacher(e.target.value)}
                            className="w-full px-5 py-3.5 bg-brand-cream border border-brand-charcoal/10 rounded-2xl text-sm font-medium text-brand-charcoal focus:outline-none focus:ring-2 focus:ring-brand-sage/40 transition-all"
                        >
                            <option value="">— Unassigned —</option>
                            {teachers.map(t => (
                                <option key={t.uid} value={t.uid}>{t.displayName}</option>
                            ))}
                        </select>
                    </Field>

                    <div className="flex gap-3 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 py-3 rounded-2xl text-brand-charcoal/60 hover:bg-brand-cream font-bold transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="flex-[2] py-3 bg-brand-sage text-white rounded-2xl font-bold shadow-lg shadow-brand-sage/20 hover:bg-brand-sage/90 transition-all disabled:opacity-50"
                        >
                            {loading ? 'Saving…' : existing ? 'Save Changes' : 'Create Batch'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

// ── Assign Students Drawer ────────────────────────────────────────────────────

function AssignStudentsDrawer({ batch, isOpen, onClose, students }: {
    batch: Batch; isOpen: boolean; onClose: () => void; students: any[];
}) {
    const [saving, setSaving] = useState(false);

    if (!isOpen) return null;

    const activeStudents = students.filter(s => s.status === 'active');
    const batchStudents = activeStudents.filter(s => s.batchId === batch.id);
    const otherStudents = activeStudents.filter(s => s.batchId !== batch.id);

    const assign = async (studentId: string) => {
        if (!isSupabaseConfigured) return;
        setSaving(true);
        try {
            await supabase.from('students').update({
                batch_id: batch.id,
                batch_name: batch.name,
            }).eq('id', studentId);
        } finally {
            setSaving(false);
        }
    };

    const unassign = async (studentId: string) => {
        if (!isSupabaseConfigured) return;
        setSaving(true);
        try {
            await supabase.from('students').update({
                batch_id: null,
                batch_name: null,
            }).eq('id', studentId);
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex">
            <div className="flex-1 bg-brand-charcoal/30 backdrop-blur-sm" onClick={onClose} />
            <div className="w-[480px] bg-white h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
                {/* Header */}
                <div className="px-8 py-6 border-b border-brand-charcoal/5 flex items-center justify-between">
                    <div>
                        <h3 className="text-xl font-serif font-bold text-brand-charcoal">Assign Students</h3>
                        <p className="text-xs text-brand-charcoal/40 font-medium mt-0.5">{batch.name} · {batch.ageGroup}</p>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-brand-cream rounded-xl text-brand-charcoal/40 hover:text-brand-charcoal transition-colors"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                    {/* Students in this batch */}
                    <div>
                        <p className="text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest mb-3">
                            In {batch.name} ({batchStudents.length})
                        </p>
                        {batchStudents.length === 0 ? (
                            <p className="text-sm text-brand-charcoal/30 font-medium py-4 text-center">No students yet</p>
                        ) : (
                            <div className="space-y-2">
                                {batchStudents.map(s => (
                                    <div key={s.id} className="flex items-center gap-4 p-3 bg-brand-sage/5 border border-brand-sage/20 rounded-2xl">
                                        {s.photoUrl ? (
                                            <img src={s.photoUrl} alt="" className="w-9 h-9 rounded-full object-cover" />
                                        ) : (
                                            <div className="w-9 h-9 rounded-full bg-brand-sage/20 flex items-center justify-center text-brand-sage font-bold text-sm">
                                                {s.firstName[0]}
                                            </div>
                                        )}
                                        <div className="flex-1 min-w-0">
                                            <p className="font-bold text-brand-charcoal text-sm">{s.firstName} {s.lastName}</p>
                                        </div>
                                        <button
                                            onClick={() => unassign(s.id)}
                                            disabled={saving}
                                            className="text-xs font-bold text-rose-500 hover:text-rose-600 px-3 py-1.5 rounded-xl hover:bg-rose-50 transition-all disabled:opacity-40"
                                        >
                                            Remove
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Other students */}
                    {otherStudents.length > 0 && (
                        <div>
                            <p className="text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest mb-3">
                                Other Students ({otherStudents.length})
                            </p>
                            <div className="space-y-2">
                                {otherStudents.map(s => (
                                    <div key={s.id} className="flex items-center gap-4 p-3 bg-white border border-brand-charcoal/5 rounded-2xl hover:border-brand-sage/20 transition-colors">
                                        {s.photoUrl ? (
                                            <img src={s.photoUrl} alt="" className="w-9 h-9 rounded-full object-cover" />
                                        ) : (
                                            <div className="w-9 h-9 rounded-full bg-brand-charcoal/5 flex items-center justify-center text-brand-charcoal/40 font-bold text-sm">
                                                {s.firstName[0]}
                                            </div>
                                        )}
                                        <div className="flex-1 min-w-0">
                                            <p className="font-bold text-brand-charcoal text-sm">{s.firstName} {s.lastName}</p>
                                            {s.batchName && (
                                                <p className="text-[10px] text-brand-charcoal/40 font-medium">{s.batchName}</p>
                                            )}
                                        </div>
                                        <button
                                            onClick={() => assign(s.id)}
                                            disabled={saving}
                                            className="text-xs font-bold text-brand-sage hover:text-brand-sage/70 px-3 py-1.5 rounded-xl hover:bg-brand-sage/10 transition-all disabled:opacity-40"
                                        >
                                            Add
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

// ── Main Component ────────────────────────────────────────────────────────────

interface BatchManagerProps {
    batchesHook: ReturnType<typeof useBatches>;
    studentsHook: ReturnType<typeof useStudents>;
    usersHook: ReturnType<typeof useUsers>;
}

export function BatchManager({ batchesHook, studentsHook, usersHook }: BatchManagerProps) {
    const { batches, loading, addBatch, updateBatch, deleteBatch } = batchesHook;
    const { students } = studentsHook;
    const { teachers } = usersHook;
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [editingBatch, setEditingBatch] = useState<Batch | null>(null);
    const [assignBatch, setAssignBatch] = useState<Batch | null>(null);

    const studentCountForBatch = (batchId: string) =>
        students.filter(s => s.batchId === batchId && s.status === 'active').length;

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-2xl font-serif font-bold text-brand-charcoal">Batches & Classes</h3>
                    <p className="text-sm text-brand-charcoal/40 font-medium mt-0.5">
                        {loading ? '…' : `${batches.length} class ${batches.length === 1 ? 'group' : 'groups'}`}
                    </p>
                </div>
                <button
                    onClick={() => setIsCreateOpen(true)}
                    className="flex items-center gap-2 px-6 py-2.5 bg-brand-sage text-white rounded-2xl text-sm font-bold shadow-lg shadow-brand-sage/20 hover:bg-brand-sage/90 transition-all"
                >
                    <Plus size={18} /> New Batch
                </button>
            </div>

            {/* Loading */}
            {loading && (
                <div className="grid grid-cols-3 gap-5">
                    {[1, 2, 3].map(i => (
                        <div key={i} className="h-44 bg-white rounded-3xl border border-brand-charcoal/5 animate-pulse" />
                    ))}
                </div>
            )}

            {/* Empty state */}
            {!loading && batches.length === 0 && (
                <div className="flex flex-col items-center justify-center py-24 bg-white rounded-3xl border border-brand-charcoal/5 shadow-sm">
                    <div className="w-16 h-16 bg-brand-sage/10 rounded-2xl flex items-center justify-center mb-4">
                        <LayoutGrid size={28} className="text-brand-sage" />
                    </div>
                    <p className="text-brand-charcoal font-bold text-lg mb-1">No batches yet</p>
                    <p className="text-brand-charcoal/40 text-sm font-medium mb-6">
                        Create class groups to organise students by age
                    </p>
                    <button
                        onClick={() => setIsCreateOpen(true)}
                        className="bg-brand-sage text-white px-8 py-3 rounded-2xl font-bold flex items-center gap-2 shadow-lg shadow-brand-sage/20 hover:bg-brand-sage/90 transition-all"
                    >
                        <Plus size={18} /> Create First Batch
                    </button>
                </div>
            )}

            {/* Batch cards grid */}
            {!loading && batches.length > 0 && (
                <div className="grid grid-cols-3 gap-5">
                    {batches.map(batch => {
                        const count = studentCountForBatch(batch.id);
                        return (
                            <div
                                key={batch.id}
                                className="bg-white rounded-3xl border border-brand-charcoal/5 shadow-sm p-6 hover:shadow-md transition-all group"
                            >
                                {/* Icon + name */}
                                <div className="flex items-start justify-between mb-5">
                                    <div className="w-12 h-12 bg-brand-sage/10 rounded-2xl flex items-center justify-center">
                                        <BookOpen size={22} className="text-brand-sage" />
                                    </div>
                                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button
                                            onClick={() => setEditingBatch(batch)}
                                            className="p-2 rounded-xl text-brand-charcoal/30 hover:bg-brand-cream hover:text-brand-charcoal transition-all"
                                        >
                                            <Pencil size={14} />
                                        </button>
                                        <button
                                            onClick={() => {
                                                if (window.confirm(`Delete batch "${batch.name}"? Students will be unassigned.`))
                                                    deleteBatch(batch.id);
                                            }}
                                            className="p-2 rounded-xl text-brand-charcoal/30 hover:bg-rose-50 hover:text-rose-500 transition-all"
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                </div>

                                <h4 className="text-lg font-serif font-bold text-brand-charcoal mb-1">{batch.name}</h4>
                                <p className="text-xs text-brand-charcoal/40 font-medium mb-4">{batch.ageGroup} · {batch.academicYear}</p>

                                <div className="space-y-2 mb-5">
                                    <div className="flex items-center gap-2 text-sm">
                                        <Users size={14} className="text-brand-charcoal/30" />
                                        <span className="font-bold text-brand-charcoal">{count}</span>
                                        <span className="text-brand-charcoal/40">students</span>
                                    </div>
                                    <div className="flex items-center gap-2 text-sm">
                                        <GraduationCap size={14} className="text-brand-charcoal/30" />
                                        <span className="text-brand-charcoal/60 font-medium truncate">
                                            {batch.classTeacherName || 'No teacher assigned'}
                                        </span>
                                    </div>
                                </div>

                                <button
                                    onClick={() => setAssignBatch(batch)}
                                    className="w-full py-2.5 border border-brand-sage/30 text-brand-sage rounded-2xl text-xs font-bold hover:bg-brand-sage hover:text-white transition-all"
                                >
                                    Manage Students
                                </button>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Modals */}
            <BatchModal
                isOpen={isCreateOpen}
                onClose={() => setIsCreateOpen(false)}
                onSave={addBatch}
                teachers={teachers}
            />

            {editingBatch && (
                <BatchModal
                    isOpen={true}
                    existing={editingBatch}
                    onClose={() => setEditingBatch(null)}
                    onSave={(data) => updateBatch(editingBatch.id, data)}
                    teachers={teachers}
                />
            )}

            {assignBatch && (
                <AssignStudentsDrawer
                    batch={assignBatch}
                    isOpen={true}
                    onClose={() => setAssignBatch(null)}
                    students={students}
                />
            )}
        </div>
    );
}
