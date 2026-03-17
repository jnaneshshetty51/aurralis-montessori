import React, { useState } from 'react';
import { X, User, Users, Heart, Save } from 'lucide-react';
import type { Student } from '../../../../packages/shared/types';

interface Props {
    student: Student;
    onClose: () => void;
    onSave: (id: string, updates: Partial<Omit<Student, 'id' | 'createdAt'>>) => Promise<void>;
}

export function EditStudentModal({ student, onClose, onSave }: Props) {
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        firstName: student.firstName,
        lastName: student.lastName,
        dateOfBirth: student.dateOfBirth,
        bloodGroup: student.bloodGroup ?? '',
        medicalInfo: student.medicalInfo ?? '',
        status: student.status,
        parentName: student.parents[0]?.name ?? '',
        parentPhone: student.parents[0]?.phone ?? '',
        parentEmail: student.parents[0]?.email ?? '',
        relation: student.parents[0]?.relation ?? 'Mother',
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            await onSave(student.id, {
                firstName: formData.firstName,
                lastName: formData.lastName,
                dateOfBirth: formData.dateOfBirth,
                bloodGroup: formData.bloodGroup,
                medicalInfo: formData.medicalInfo,
                status: formData.status as Student['status'],
                parents: [{
                    name: formData.parentName,
                    phone: formData.parentPhone,
                    email: formData.parentEmail,
                    relation: formData.relation,
                }],
                pickupAuthorization: [formData.parentName],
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
            <div className="bg-brand-cream w-full max-w-2xl rounded-[40px] shadow-2xl overflow-hidden border border-white/50 animate-in fade-in zoom-in duration-300">
                {/* Header */}
                <div className="px-10 py-8 border-b border-brand-charcoal/5 flex justify-between items-center bg-white">
                    <div>
                        <h3 className="text-2xl font-serif font-bold text-brand-charcoal">Edit Student</h3>
                        <p className="text-xs text-brand-charcoal/40 font-bold uppercase tracking-widest mt-1">
                            {student.firstName} {student.lastName}
                        </p>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-brand-cream rounded-2xl transition-colors text-brand-charcoal/40 hover:text-brand-charcoal">
                        <X size={24} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-10 space-y-10 max-h-[70vh] overflow-y-auto">
                    {/* Student Profile */}
                    <div className="space-y-6">
                        <div className="flex items-center gap-2 text-brand-sage">
                            <User size={18} className="stroke-[2.5]" />
                            <h4 className="font-bold text-sm uppercase tracking-wider">Student Profile</h4>
                        </div>
                        <div className="grid grid-cols-2 gap-6">
                            <Input label="First Name" value={formData.firstName} onChange={(v) => setFormData({ ...formData, firstName: v })} required />
                            <Input label="Last Name" value={formData.lastName} onChange={(v) => setFormData({ ...formData, lastName: v })} required />
                            <Input label="Date of Birth" type="date" value={formData.dateOfBirth} onChange={(v) => setFormData({ ...formData, dateOfBirth: v })} required />
                            <Input label="Blood Group" value={formData.bloodGroup} onChange={(v) => setFormData({ ...formData, bloodGroup: v })} placeholder="e.g. O+" />
                        </div>
                        <div className="space-y-2">
                            <label className="text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest ml-1">Status</label>
                            <select
                                value={formData.status}
                                onChange={(e) => setFormData({ ...formData, status: e.target.value as Student['status'] })}
                                className="w-full bg-white border border-brand-charcoal/10 rounded-2xl px-5 py-3.5 text-brand-charcoal font-bold text-sm focus:outline-none focus:ring-2 focus:ring-brand-sage/20 transition-all"
                            >
                                <option value="active">Active</option>
                                <option value="inactive">Inactive</option>
                                <option value="lead">Lead</option>
                            </select>
                        </div>
                    </div>

                    {/* Guardian */}
                    <div className="space-y-6">
                        <div className="flex items-center gap-2 text-brand-blue">
                            <Users size={18} className="stroke-[2.5]" />
                            <h4 className="font-bold text-sm uppercase tracking-wider">Primary Guardian</h4>
                        </div>
                        <div className="grid grid-cols-2 gap-6">
                            <Input label="Full Name" value={formData.parentName} onChange={(v) => setFormData({ ...formData, parentName: v })} required />
                            <Input label="Relation" value={formData.relation} onChange={(v) => setFormData({ ...formData, relation: v })} placeholder="Mother / Father" />
                            <Input label="Phone Number" value={formData.parentPhone} onChange={(v) => setFormData({ ...formData, parentPhone: v })} required />
                            <Input label="Email Address" type="email" value={formData.parentEmail} onChange={(v) => setFormData({ ...formData, parentEmail: v })} />
                        </div>
                    </div>

                    {/* Medical */}
                    <div className="space-y-6">
                        <div className="flex items-center gap-2 text-brand-pink">
                            <Heart size={18} className="stroke-[2.5]" />
                            <h4 className="font-bold text-sm uppercase tracking-wider">Wellness & Care</h4>
                        </div>
                        <textarea
                            className="w-full bg-white border border-brand-charcoal/10 rounded-2xl p-4 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-sage/20 transition-all placeholder:text-brand-charcoal/20 min-h-[100px]"
                            placeholder="Allergies, chronic conditions, or specific care instructions..."
                            value={formData.medicalInfo}
                            onChange={(e) => setFormData({ ...formData, medicalInfo: e.target.value })}
                        />
                    </div>
                </form>

                {/* Footer */}
                <div className="px-10 py-8 bg-white border-t border-brand-charcoal/5 flex gap-4">
                    <button type="button" onClick={onClose} className="flex-1 px-8 py-4 rounded-3xl font-bold text-brand-charcoal/60 hover:bg-brand-cream transition-colors">
                        Cancel
                    </button>
                    <button
                        onClick={handleSubmit}
                        disabled={loading}
                        className="flex-[2] bg-brand-sage hover:bg-brand-sage/90 text-white px-8 py-4 rounded-3xl font-bold shadow-xl shadow-brand-sage/20 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
                    >
                        {loading ? 'Saving…' : (
                            <>
                                <Save size={18} />
                                Save Changes
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}

function Input({ label, value, onChange, type = 'text', required = false, placeholder = '' }: {
    label: string; value: string; onChange: (v: string) => void; type?: string; required?: boolean; placeholder?: string;
}) {
    return (
        <div className="space-y-2">
            <label className="text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest ml-1">{label}</label>
            <input
                type={type}
                required={required}
                placeholder={placeholder}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className="w-full bg-white border border-brand-charcoal/10 rounded-2xl px-5 py-3.5 text-brand-charcoal font-bold text-sm focus:outline-none focus:ring-2 focus:ring-brand-sage/20 transition-all placeholder:text-brand-charcoal/20 shadow-sm"
            />
        </div>
    );
}
