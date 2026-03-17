import React, { useState } from 'react';
import { X, UserPlus } from 'lucide-react';
import type { Lead } from '../../../../packages/shared/types';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    onAdd: (lead: Omit<Lead, 'id' | 'createdAt'>) => Promise<void>;
}

export function AddLeadModal({ isOpen, onClose, onAdd }: Props) {
    const [loading, setLoading] = useState(false);
    const [form, setForm] = useState({
        childName: '',
        childDOB: '',
        parentName: '',
        parentPhone: '',
        parentEmail: '',
        source: 'referral' as Lead['source'],
        notes: '',
    });

    if (!isOpen) return null;

    const set = (k: keyof typeof form) => (v: string) => setForm(f => ({ ...f, [k]: v }));

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            await onAdd({ ...form, status: 'new' });
            onClose();
            setForm({ childName: '', childDOB: '', parentName: '', parentPhone: '', parentEmail: '', source: 'referral', notes: '' });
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
                        <h3 className="text-2xl font-serif font-bold text-brand-charcoal">Add Lead</h3>
                        <p className="text-xs text-brand-charcoal/40 font-bold uppercase tracking-widest mt-1">Capture a new prospect</p>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-brand-cream rounded-2xl transition-colors text-brand-charcoal/40 hover:text-brand-charcoal">
                        <X size={24} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-10 space-y-5 max-h-[70vh] overflow-y-auto">
                    <div className="grid grid-cols-2 gap-5">
                        <Field label="Child's Name" value={form.childName} onChange={set('childName')} required />
                        <Field label="Date of Birth" type="date" value={form.childDOB} onChange={set('childDOB')} />
                        <Field label="Parent / Guardian" value={form.parentName} onChange={set('parentName')} required />
                        <Field label="Phone Number" value={form.parentPhone} onChange={set('parentPhone')} required />
                        <Field label="Email" type="email" value={form.parentEmail} onChange={set('parentEmail')} />
                        <div className="space-y-2">
                            <label className="text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest ml-1">Source</label>
                            <select
                                value={form.source}
                                onChange={e => set('source')(e.target.value)}
                                className="w-full bg-white border border-brand-charcoal/10 rounded-2xl px-5 py-3.5 text-brand-charcoal font-bold text-sm focus:outline-none focus:ring-2 focus:ring-brand-sage/20 transition-all"
                            >
                                <option value="website">Website</option>
                                <option value="referral">Referral</option>
                                <option value="walk-in">Walk-in</option>
                                <option value="instagram">Instagram</option>
                                <option value="other">Other</option>
                            </select>
                        </div>
                    </div>
                    <div className="space-y-2">
                        <label className="text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest ml-1">Notes</label>
                        <textarea
                            value={form.notes}
                            onChange={e => set('notes')(e.target.value)}
                            placeholder="Any relevant notes about this inquiry…"
                            className="w-full bg-white border border-brand-charcoal/10 rounded-2xl p-4 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-sage/20 transition-all placeholder:text-brand-charcoal/20 min-h-[80px]"
                        />
                    </div>
                </form>

                <div className="px-10 py-8 bg-white border-t border-brand-charcoal/5 flex gap-4">
                    <button type="button" onClick={onClose} className="flex-1 px-8 py-4 rounded-3xl font-bold text-brand-charcoal/60 hover:bg-brand-cream transition-colors">
                        Cancel
                    </button>
                    <button
                        onClick={handleSubmit}
                        disabled={loading || !form.childName || !form.parentPhone}
                        className="flex-[2] bg-brand-charcoal hover:bg-brand-charcoal/90 text-white px-8 py-4 rounded-3xl font-bold shadow-xl shadow-brand-charcoal/20 transition-all flex items-center justify-center gap-3 disabled:opacity-40"
                    >
                        {loading ? 'Adding…' : <><UserPlus size={18} /> Add to Pipeline</>}
                    </button>
                </div>
            </div>
        </div>
    );
}

function Field({ label, value, onChange, type = 'text', required = false }: {
    label: string; value: string; onChange: (v: string) => void; type?: string; required?: boolean;
}) {
    return (
        <div className="space-y-2">
            <label className="text-xs font-bold text-brand-charcoal/40 uppercase tracking-widest ml-1">{label}</label>
            <input
                type={type}
                required={required}
                value={value}
                onChange={e => onChange(e.target.value)}
                className="w-full bg-white border border-brand-charcoal/10 rounded-2xl px-5 py-3.5 text-brand-charcoal font-bold text-sm focus:outline-none focus:ring-2 focus:ring-brand-sage/20 transition-all placeholder:text-brand-charcoal/20 shadow-sm"
            />
        </div>
    );
}
